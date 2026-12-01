import type { NextRequest } from 'next/server';
import { Types } from 'mongoose';
import { requireWorkspaceAccess } from '@/server/rbac';
import { connectToDatabase } from '@/server/db/connection';
import { errors, handleRoute, ok } from '@/server/http';
import TaskDependencyModel from '@/server/models/TaskDependency';
import TaskModel from '@/server/models/Task';
import { taskDTO } from '@/server/serialize';
import { logActivity, wouldCreateDependencyCycle } from '@/server/services';
import { dependencySchema, parseJson } from '@/server/validation';

export const dynamic = 'force-dynamic';

type Params = { params: Promise<{ taskId: string }> };

export async function POST(request: NextRequest, { params }: Params) {
  return handleRoute(async () => {
    const { taskId } = await params;
    await connectToDatabase();
    if (!Types.ObjectId.isValid(taskId)) throw errors.notFound('Task');

    const task = await TaskModel.findById(taskId).lean();
    if (!task) throw errors.notFound('Task');

    const workspaceId = String(task.workspaceId);
    const access = await requireWorkspaceAccess(request, workspaceId, [
      'owner',
      'admin',
      'project_manager',
      'member',
    ]);

    const { dependsOnTaskId } = await parseJson(request, dependencySchema);
    const blocker = await TaskModel.findOne({
      _id: new Types.ObjectId(dependsOnTaskId),
      workspaceId: task.workspaceId,
    }).lean();
    if (!blocker) throw errors.notFound('Dependency task');

    if (await wouldCreateDependencyCycle(taskId, dependsOnTaskId)) {
      throw errors.badRequest('Cannot add dependency because it creates a circular dependency cycle.');
    }

    await TaskDependencyModel.updateOne(
      { taskId: task._id, dependsOnTaskId: blocker._id },
      { $setOnInsert: { workspaceId: task.workspaceId } },
      { upsert: true },
    );

    await logActivity(
      workspaceId,
      access.auth.userId,
      `linked dependency "${blocker.title}" -> "${task.title}"`,
      'task',
      task._id,
    );

    const [deps, populated] = await Promise.all([
      TaskDependencyModel.find({
        $or: [{ taskId: task._id }, { dependsOnTaskId: task._id }],
      }).lean(),
      TaskModel.findById(task._id).populate('assigneeId', 'name email headline city avatar').lean(),
    ]);

    return ok({
      task: taskDTO(populated, {
        dependsOn: deps.filter((d) => String(d.taskId) === taskId).map((d) => String(d.dependsOnTaskId)),
        blocks: deps.filter((d) => String(d.dependsOnTaskId) === taskId).map((d) => String(d.taskId)),
      }),
    });
  });
}

export async function DELETE(request: NextRequest, { params }: Params) {
  return handleRoute(async () => {
    const { taskId } = await params;
    await connectToDatabase();
    if (!Types.ObjectId.isValid(taskId)) throw errors.notFound('Task');

    const task = await TaskModel.findById(taskId).lean();
    if (!task) throw errors.notFound('Task');

    await requireWorkspaceAccess(request, String(task.workspaceId), [
      'owner',
      'admin',
      'project_manager',
      'member',
    ]);

    const depId = request.nextUrl.searchParams.get('dependsOnTaskId');
    let targetId = depId;
    if (!targetId) {
      const body = await parseJson(request, dependencySchema);
      targetId = body.dependsOnTaskId;
    }

    if (!targetId || !Types.ObjectId.isValid(targetId)) {
      throw errors.badRequest('Provide a valid dependsOnTaskId.');
    }

    await TaskDependencyModel.deleteOne({
      taskId: task._id,
      dependsOnTaskId: new Types.ObjectId(targetId),
    });

    return ok({ removed: true, taskId, dependsOnTaskId: targetId });
  });
}
