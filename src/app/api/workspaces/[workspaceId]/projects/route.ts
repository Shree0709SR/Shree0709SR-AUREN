import type { NextRequest } from 'next/server';
import { Types } from 'mongoose';
import { requireWorkspaceAccess } from '@/server/rbac';
import { connectToDatabase } from '@/server/db/connection';
import { errors, handleRoute, ok } from '@/server/http';
import ProjectModel from '@/server/models/Project';
import TaskModel from '@/server/models/Task';
import WorkspaceMembershipModel from '@/server/models/WorkspaceMembership';
import WorkspaceModel from '@/server/models/Workspace';
import { projectDTO } from '@/server/serialize';
import { logActivity, notifyUsers } from '@/server/services';
import { parseJson, projectCreateSchema } from '@/server/validation';

export const dynamic = 'force-dynamic';

type Params = { params: Promise<{ workspaceId: string }> };

export async function GET(request: NextRequest, { params }: Params) {
  return handleRoute(async () => {
    const { workspaceId } = await params;
    await connectToDatabase();
    await requireWorkspaceAccess(request, workspaceId);

    const status = request.nextUrl.searchParams.get('status') ?? '';
    const filter: Record<string, unknown> = { workspaceId: new Types.ObjectId(workspaceId) };
    if (status && status !== 'all') filter.status = status;

    const projects = await ProjectModel.find(filter)
      .populate('managerId', 'name email headline city avatar')
      .populate('memberIds', 'name email headline city avatar')
      .sort({ updatedAt: -1 })
      .lean();

    const projectIds = projects.map((p) => p._id);
    const taskCounts = projectIds.length
      ? await TaskModel.aggregate<{ _id: Types.ObjectId; total: number; completed: number }>([
          { $match: { projectId: { $in: projectIds } } },
          {
            $group: {
              _id: '$projectId',
              total: { $sum: 1 },
              completed: { $sum: { $cond: [{ $eq: ['$status', 'completed'] }, 1, 0] } },
            },
          },
        ])
      : [];

    const countsMap = new Map(taskCounts.map((c) => [String(c._id), c]));

    return ok({
      items: projects.map((p) => {
        const c = countsMap.get(String(p._id));
        return projectDTO(p, {
          taskCount: c?.total ?? 0,
          completedTaskCount: c?.completed ?? 0,
        });
      }),
    });
  });
}

export async function POST(request: NextRequest, { params }: Params) {
  return handleRoute(async () => {
    const { workspaceId } = await params;
    await connectToDatabase();
    const access = await requireWorkspaceAccess(request, workspaceId, ['owner', 'admin', 'project_manager']);
    const body = await parseJson(request, projectCreateSchema);

    const managerId = body.managerId ?? access.auth.userId;
    const allCandidateIds = [...new Set([managerId, ...body.memberIds])];
    const activeMembers = await WorkspaceMembershipModel.find({
      workspaceId: new Types.ObjectId(workspaceId),
      userId: { $in: allCandidateIds.map((id) => new Types.ObjectId(id)) },
      status: 'active',
    }).select('userId').lean();

    const activeSet = new Set(activeMembers.map((m) => String(m.userId)));
    if (!activeSet.has(managerId)) {
      throw errors.badRequest('Project manager must be an active member of this workspace.');
    }

    const validMemberIds = body.memberIds.filter((id) => activeSet.has(id));
    if (!validMemberIds.includes(managerId)) validMemberIds.push(managerId);

    const project = await ProjectModel.create({
      workspaceId: new Types.ObjectId(workspaceId),
      title: body.title,
      description: body.description || 'Project workspace deliverable.',
      category: body.category,
      startDate: body.startDate,
      deadline: body.deadline,
      priority: body.priority,
      status: body.status,
      managerId: new Types.ObjectId(managerId),
      memberIds: validMemberIds.map((id) => new Types.ObjectId(id)),
      progress: 0,
      createdBy: new Types.ObjectId(access.auth.userId),
    });

    const projectCount = await ProjectModel.countDocuments({ workspaceId: new Types.ObjectId(workspaceId) });
    await WorkspaceModel.updateOne(
      { _id: new Types.ObjectId(workspaceId) },
      { $set: { projectCount } },
    );

    const notifyTargets = validMemberIds.filter((id) => id !== access.auth.userId);
    await Promise.all([
      logActivity(workspaceId, access.auth.userId, `created project "${project.title}"`, 'project', project._id),
      notifyUsers(notifyTargets, {
        type: 'project_created',
        title: `New project: ${project.title}`,
        body: `${access.auth.user.name} added you to project ${project.title} in ${String(access.workspace.name)}.`,
        href: `/work/${workspaceId}?tab=projects`,
        workspaceId,
        projectId: project._id,
      }),
    ]);

    const populated = await ProjectModel.findById(project._id)
      .populate('managerId', 'name email headline city avatar')
      .populate('memberIds', 'name email headline city avatar')
      .lean();

    return ok(
      { project: projectDTO(populated, { taskCount: 0, completedTaskCount: 0 }) },
      undefined,
      201,
    );
  });
}
