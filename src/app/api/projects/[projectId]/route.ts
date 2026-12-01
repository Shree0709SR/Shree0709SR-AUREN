import type { NextRequest } from 'next/server';
import { Types } from 'mongoose';
import { requireWorkspaceAccess } from '@/server/rbac';
import { connectToDatabase } from '@/server/db/connection';
import { errors, handleRoute, ok } from '@/server/http';
import CommentModel from '@/server/models/Comment';
import ProjectModel from '@/server/models/Project';
import ProjectStageModel from '@/server/models/ProjectStage';
import TaskDependencyModel from '@/server/models/TaskDependency';
import TaskModel from '@/server/models/Task';
import WorkspaceMembershipModel from '@/server/models/WorkspaceMembership';
import WorkspaceModel from '@/server/models/Workspace';
import { projectDTO } from '@/server/serialize';
import { logActivity, notifyUsers } from '@/server/services';
import { parseJson, projectUpdateSchema } from '@/server/validation';

export const dynamic = 'force-dynamic';

type Params = { params: Promise<{ projectId: string }> };

export async function GET(request: NextRequest, { params }: Params) {
  return handleRoute(async () => {
    const { projectId } = await params;
    await connectToDatabase();
    if (!Types.ObjectId.isValid(projectId)) throw errors.notFound('Project');

    const project = await ProjectModel.findById(projectId)
      .populate('managerId', 'name email headline city avatar')
      .populate('memberIds', 'name email headline city avatar')
      .lean();
    if (!project) throw errors.notFound('Project');

    await requireWorkspaceAccess(request, String(project.workspaceId));

    const [taskCount, completedTaskCount] = await Promise.all([
      TaskModel.countDocuments({ projectId: project._id }),
      TaskModel.countDocuments({ projectId: project._id, status: 'completed' }),
    ]);

    return ok({ project: projectDTO(project, { taskCount, completedTaskCount }) });
  });
}

export async function PATCH(request: NextRequest, { params }: Params) {
  return handleRoute(async () => {
    const { projectId } = await params;
    await connectToDatabase();
    if (!Types.ObjectId.isValid(projectId)) throw errors.notFound('Project');

    const existing = await ProjectModel.findById(projectId).lean();
    if (!existing) throw errors.notFound('Project');

    const workspaceId = String(existing.workspaceId);
    const access = await requireWorkspaceAccess(request, workspaceId, ['owner', 'admin', 'project_manager']);
    const body = await parseJson(request, projectUpdateSchema);

    const updates: Record<string, unknown> = { ...body };
    if (body.memberIds) {
      const activeMembers = await WorkspaceMembershipModel.find({
        workspaceId: existing.workspaceId,
        userId: { $in: body.memberIds.map((id) => new Types.ObjectId(id)) },
        status: 'active',
      }).select('userId').lean();
      updates.memberIds = activeMembers.map((m) => m.userId);
    }

    const updated = await ProjectModel.findByIdAndUpdate(
      projectId,
      { $set: updates },
      { new: true, runValidators: true },
    )
      .populate('managerId', 'name email headline city avatar')
      .populate('memberIds', 'name email headline city avatar')
      .lean();
    if (!updated) throw errors.notFound('Project');

    const [taskCount, completedTaskCount] = await Promise.all([
      TaskModel.countDocuments({ projectId: updated._id }),
      TaskModel.countDocuments({ projectId: updated._id, status: 'completed' }),
    ]);

    const memberIds = (updated.memberIds ?? [])
      .map((m) => String((m as unknown as { _id?: Types.ObjectId })._id ?? m))
      .filter((id) => id !== access.auth.userId);

    await Promise.all([
      logActivity(workspaceId, access.auth.userId, `updated project "${updated.title}"`, 'project', updated._id),
      notifyUsers(memberIds, {
        type: 'project_updated',
        title: `Project updated: ${updated.title}`,
        body: `${access.auth.user.name} updated ${updated.title}.`,
        href: `/work/${workspaceId}?tab=projects`,
        workspaceId,
        projectId: updated._id,
      }),
    ]);

    return ok({ project: projectDTO(updated, { taskCount, completedTaskCount }) });
  });
}

export async function DELETE(request: NextRequest, { params }: Params) {
  return handleRoute(async () => {
    const { projectId } = await params;
    await connectToDatabase();
    if (!Types.ObjectId.isValid(projectId)) throw errors.notFound('Project');

    const existing = await ProjectModel.findById(projectId).lean();
    if (!existing) throw errors.notFound('Project');

    const workspaceId = String(existing.workspaceId);
    const access = await requireWorkspaceAccess(request, workspaceId, ['owner', 'admin', 'project_manager']);

    const tasks = await TaskModel.find({ projectId: existing._id }).select('_id').lean();
    const taskIds = tasks.map((t) => t._id);

    await Promise.all([
      ProjectStageModel.deleteMany({ projectId: existing._id }),
      TaskModel.deleteMany({ projectId: existing._id }),
      taskIds.length
        ? TaskDependencyModel.deleteMany({
            $or: [{ taskId: { $in: taskIds } }, { dependsOnTaskId: { $in: taskIds } }],
          })
        : Promise.resolve(),
      taskIds.length
        ? CommentModel.deleteMany({ targetType: 'task', targetId: { $in: taskIds } })
        : Promise.resolve(),
      ProjectModel.deleteOne({ _id: existing._id }),
    ]);

    const projectCount = await ProjectModel.countDocuments({ workspaceId: existing.workspaceId });
    await WorkspaceModel.updateOne({ _id: existing.workspaceId }, { $set: { projectCount } });

    await logActivity(workspaceId, access.auth.userId, `deleted project "${existing.title}"`, 'project', existing._id);

    return ok({ deleted: true, projectId });
  });
}
