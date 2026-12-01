import type { NextRequest } from 'next/server';
import { Types } from 'mongoose';
import { requireWorkspaceAccess } from '@/server/rbac';
import { connectToDatabase } from '@/server/db/connection';
import { errors, handleRoute, ok } from '@/server/http';
import ProjectModel from '@/server/models/Project';
import TaskDependencyModel from '@/server/models/TaskDependency';
import TaskModel from '@/server/models/Task';
import WorkspaceMembershipModel from '@/server/models/WorkspaceMembership';
import { taskDTO } from '@/server/serialize';
import {
  createDependencies, logActivity, notifyUsers, recalculateProjectProgress,
} from '@/server/services';
import { parseJson, taskCreateSchema } from '@/server/validation';

export const dynamic = 'force-dynamic';

type Params = { params: Promise<{ projectId: string }> };

export async function GET(request: NextRequest, { params }: Params) {
  return handleRoute(async () => {
    const { projectId } = await params;
    await connectToDatabase();
    if (!Types.ObjectId.isValid(projectId)) throw errors.notFound('Project');

    const project = await ProjectModel.findById(projectId).lean();
    if (!project) throw errors.notFound('Project');

    await requireWorkspaceAccess(request, String(project.workspaceId));

    const sp = request.nextUrl.searchParams;
    const status = sp.get('status') ?? '';
    const priority = sp.get('priority') ?? '';
    const assigneeId = sp.get('assigneeId') ?? '';
    const overdueOnly = sp.get('overdue') === 'true';

    const filter: Record<string, unknown> = { projectId: project._id };
    if (status && status !== 'all') filter.status = status;
    if (priority && priority !== 'all') filter.priority = priority;
    if (assigneeId && Types.ObjectId.isValid(assigneeId)) filter.assigneeId = new Types.ObjectId(assigneeId);
    if (overdueOnly) {
      filter.status = { $ne: 'completed' };
      filter.deadline = { $lt: new Date() };
    }

    const tasks = await TaskModel.find(filter)
      .populate('assigneeId', 'name email headline city avatar')
      .sort({ order: 1, createdAt: -1 })
      .lean();

    const taskIds = tasks.map((t) => t._id);
    const deps = taskIds.length
      ? await TaskDependencyModel.find({
          $or: [{ taskId: { $in: taskIds } }, { dependsOnTaskId: { $in: taskIds } }],
        }).lean()
      : [];

    const dependsMap = new Map<string, string[]>();
    const blocksMap = new Map<string, string[]>();
    for (const d of deps) {
      const tId = String(d.taskId);
      const depId = String(d.dependsOnTaskId);
      dependsMap.set(tId, [...(dependsMap.get(tId) ?? []), depId]);
      blocksMap.set(depId, [...(blocksMap.get(depId) ?? []), tId]);
    }

    return ok({
      items: tasks.map((t) =>
        taskDTO(t, {
          dependsOn: dependsMap.get(String(t._id)) ?? [],
          blocks: blocksMap.get(String(t._id)) ?? [],
        }),
      ),
    });
  });
}

export async function POST(request: NextRequest, { params }: Params) {
  return handleRoute(async () => {
    const { projectId } = await params;
    await connectToDatabase();
    if (!Types.ObjectId.isValid(projectId)) throw errors.notFound('Project');

    const project = await ProjectModel.findById(projectId).lean();
    if (!project) throw errors.notFound('Project');

    const workspaceId = String(project.workspaceId);
    const access = await requireWorkspaceAccess(request, workspaceId, [
      'owner',
      'admin',
      'project_manager',
      'member',
    ]);

    const body = await parseJson(request, taskCreateSchema);

    if (body.assigneeId) {
      const isMember = await WorkspaceMembershipModel.exists({
        workspaceId: project.workspaceId,
        userId: new Types.ObjectId(body.assigneeId),
        status: 'active',
      });
      if (!isMember) throw errors.badRequest('Task assignee must be a workspace member.');
    }

    let validDependsOn: string[] = [];
    if (body.dependsOn.length) {
      const depTasks = await TaskModel.find({
        _id: { $in: body.dependsOn.map((id) => new Types.ObjectId(id)) },
        workspaceId: project.workspaceId,
      }).select('_id').lean();
      validDependsOn = depTasks.map((t) => String(t._id));
    }

    const lastTask = await TaskModel.findOne({ projectId: project._id })
      .sort({ order: -1 })
      .select('order')
      .lean();

    const task = await TaskModel.create({
      workspaceId: project.workspaceId,
      projectId: project._id,
      title: body.title,
      description: body.description,
      status: body.status,
      priority: body.priority,
      deadline: body.deadline,
      assigneeId: body.assigneeId ? new Types.ObjectId(body.assigneeId) : undefined,
      tags: body.tags,
      createdBy: new Types.ObjectId(access.auth.userId),
      order: lastTask ? lastTask.order + 1 : 0,
      completedAt: body.status === 'completed' ? new Date() : undefined,
    });

    if (validDependsOn.length) {
      await createDependencies(project.workspaceId, task._id, validDependsOn);
    }

    await recalculateProjectProgress(project._id);

    const tasksToNotify = body.assigneeId && body.assigneeId !== access.auth.userId ? [body.assigneeId] : [];
    await Promise.all([
      logActivity(workspaceId, access.auth.userId, `created task "${task.title}"`, 'task', task._id),
      notifyUsers(tasksToNotify, {
        type: 'task_assigned',
        title: `Task assigned: ${task.title}`,
        body: `${access.auth.user.name} assigned you "${task.title}" in ${project.title}.`,
        href: `/work/${workspaceId}?tab=tasks`,
        workspaceId,
        projectId: project._id,
        taskId: task._id,
      }),
    ]);

    await task.populate('assigneeId', 'name email headline city avatar');

    return ok(
      { task: taskDTO(task.toObject(), { dependsOn: validDependsOn, blocks: [] }) },
      undefined,
      201,
    );
  });
}
