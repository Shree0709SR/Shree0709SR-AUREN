import type { NextRequest } from 'next/server';
import { Types } from 'mongoose';
import { requireWorkspaceAccess } from '@/server/rbac';
import { connectToDatabase } from '@/server/db/connection';
import { errors, handleRoute, ok } from '@/server/http';
import CommentModel from '@/server/models/Comment';
import TaskDependencyModel from '@/server/models/TaskDependency';
import TaskModel from '@/server/models/Task';
import WorkspaceMembershipModel from '@/server/models/WorkspaceMembership';
import { taskDTO } from '@/server/serialize';
import {
  logActivity, notifyUsers, recalculateProjectProgress, wouldCreateDependencyCycle,
} from '@/server/services';
import { parseJson, taskUpdateSchema } from '@/server/validation';

export const dynamic = 'force-dynamic';

type Params = { params: Promise<{ taskId: string }> };

async function getTaskRelations(taskId: Types.ObjectId) {
  const deps = await TaskDependencyModel.find({
    $or: [{ taskId }, { dependsOnTaskId: taskId }],
  }).lean();
  const dependsOn = deps.filter((d) => String(d.taskId) === String(taskId)).map((d) => String(d.dependsOnTaskId));
  const blocks = deps.filter((d) => String(d.dependsOnTaskId) === String(taskId)).map((d) => String(d.taskId));
  return { dependsOn, blocks };
}

export async function GET(request: NextRequest, { params }: Params) {
  return handleRoute(async () => {
    const { taskId } = await params;
    await connectToDatabase();
    if (!Types.ObjectId.isValid(taskId)) throw errors.notFound('Task');

    const task = await TaskModel.findById(taskId)
      .populate('assigneeId', 'name email headline city avatar')
      .lean();
    if (!task) throw errors.notFound('Task');

    await requireWorkspaceAccess(request, String(task.workspaceId));
    const relations = await getTaskRelations(task._id);

    return ok({ task: taskDTO(task, relations) });
  });
}

export async function PATCH(request: NextRequest, { params }: Params) {
  return handleRoute(async () => {
    const { taskId } = await params;
    await connectToDatabase();
    if (!Types.ObjectId.isValid(taskId)) throw errors.notFound('Task');

    const existing = await TaskModel.findById(taskId).lean();
    if (!existing) throw errors.notFound('Task');

    const workspaceId = String(existing.workspaceId);
    const access = await requireWorkspaceAccess(request, workspaceId, [
      'owner',
      'admin',
      'project_manager',
      'member',
    ]);

    const body = await parseJson(request, taskUpdateSchema);

    if (body.assigneeId) {
      const isMember = await WorkspaceMembershipModel.exists({
        workspaceId: existing.workspaceId,
        userId: new Types.ObjectId(body.assigneeId),
        status: 'active',
      });
      if (!isMember) throw errors.badRequest('Task assignee must be a workspace member.');
    }

    if (body.dependsOn) {
      for (const depId of body.dependsOn) {
        if (await wouldCreateDependencyCycle(taskId, depId)) {
          throw errors.badRequest('That dependency would create a circular cycle.');
        }
      }
      await TaskDependencyModel.deleteMany({ taskId: existing._id });
      const validDeps = await TaskModel.find({
        _id: { $in: body.dependsOn.map((id) => new Types.ObjectId(id)) },
        workspaceId: existing.workspaceId,
      }).select('_id').lean();
      if (validDeps.length) {
        await TaskDependencyModel.insertMany(
          validDeps.map((d) => ({
            workspaceId: existing.workspaceId,
            taskId: existing._id,
            dependsOnTaskId: d._id,
          })),
          { ordered: false },
        );
      }
    }

    // Prevent completing a task if it has incomplete blocking dependencies.
    if (body.status === 'completed') {
      const deps = await TaskDependencyModel.find({ taskId: existing._id }).select('dependsOnTaskId').lean();
      if (deps.length) {
        const incompleteDeps = await TaskModel.countDocuments({
          _id: { $in: deps.map((d) => d.dependsOnTaskId) },
          status: { $ne: 'completed' },
        });
        if (incompleteDeps > 0) {
          throw errors.badRequest('Complete blocking dependency tasks before completing this task.');
        }
      }
    }

    const { dependsOn: _ignoredDeps, ...fieldUpdates } = body;
    void _ignoredDeps;
    const updates: Record<string, unknown> = { ...fieldUpdates };
    if (body.status === 'completed' && existing.status !== 'completed') {
      updates.completedAt = new Date();
    } else if (body.status && body.status !== 'completed') {
      updates.completedAt = null;
    }

    const updated = await TaskModel.findByIdAndUpdate(
      taskId,
      { $set: updates },
      { new: true, runValidators: true },
    )
      .populate('assigneeId', 'name email headline city avatar')
      .lean();
    if (!updated) throw errors.notFound('Task');

    await recalculateProjectProgress(existing.projectId);

    const prevAssignee = existing.assigneeId ? String(existing.assigneeId) : undefined;
    const nextAssignee = updated.assigneeId
      ? String((updated.assigneeId as unknown as { _id?: Types.ObjectId })._id ?? updated.assigneeId)
      : undefined;

    if (nextAssignee && nextAssignee !== prevAssignee && nextAssignee !== access.auth.userId) {
      await notifyUsers([nextAssignee], {
        type: 'task_assigned',
        title: `Task assigned: ${updated.title}`,
        body: `${access.auth.user.name} assigned "${updated.title}" to you.`,
        href: `/work/${workspaceId}?tab=tasks`,
        workspaceId,
        projectId: existing.projectId,
        taskId: updated._id,
      });
    } else if (body.status && body.status !== existing.status) {
      const targets = [String(existing.createdBy), nextAssignee]
        .filter((id): id is string => Boolean(id) && id !== access.auth.userId);
      await notifyUsers(targets, {
        type: body.status === 'completed' ? 'task_completed' : 'task_updated',
        title:
          body.status === 'completed'
            ? `Task completed: ${updated.title}`
            : `Task updated: ${updated.title}`,
        body: `${access.auth.user.name} moved "${updated.title}" to ${body.status.replace('_', ' ')}.`,
        href: `/work/${workspaceId}?tab=tasks`,
        workspaceId,
        projectId: existing.projectId,
        taskId: updated._id,
      });
    }

    await logActivity(
      workspaceId,
      access.auth.userId,
      body.status === 'completed' ? `completed task "${updated.title}"` : `updated task "${updated.title}"`,
      'task',
      updated._id,
    );

    const relations = await getTaskRelations(updated._id);
    return ok({ task: taskDTO(updated, relations) });
  });
}

export async function DELETE(request: NextRequest, { params }: Params) {
  return handleRoute(async () => {
    const { taskId } = await params;
    await connectToDatabase();
    if (!Types.ObjectId.isValid(taskId)) throw errors.notFound('Task');

    const existing = await TaskModel.findById(taskId).lean();
    if (!existing) throw errors.notFound('Task');

    const workspaceId = String(existing.workspaceId);
    const access = await requireWorkspaceAccess(request, workspaceId, ['owner', 'admin', 'project_manager']);

    await Promise.all([
      TaskModel.deleteOne({ _id: existing._id }),
      TaskDependencyModel.deleteMany({
        $or: [{ taskId: existing._id }, { dependsOnTaskId: existing._id }],
      }),
      CommentModel.deleteMany({ targetType: 'task', targetId: existing._id }),
    ]);

    await recalculateProjectProgress(existing.projectId);
    await logActivity(workspaceId, access.auth.userId, `deleted task "${existing.title}"`, 'task', existing._id);

    return ok({ deleted: true, taskId });
  });
}
