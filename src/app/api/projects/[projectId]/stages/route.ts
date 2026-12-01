import type { NextRequest } from 'next/server';
import { Types } from 'mongoose';
import { requireWorkspaceAccess } from '@/server/rbac';
import { connectToDatabase } from '@/server/db/connection';
import { errors, handleRoute, ok } from '@/server/http';
import ProjectModel from '@/server/models/Project';
import ProjectStageModel from '@/server/models/ProjectStage';
import { stageDTO } from '@/server/serialize';
import { logActivity } from '@/server/services';
import { parseJson, stageCreateSchema } from '@/server/validation';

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

    const stages = await ProjectStageModel.find({ projectId: project._id })
      .populate('assigneeId', 'name email headline city avatar')
      .sort({ order: 1, createdAt: 1 })
      .lean();

    return ok({ items: stages.map((s) => stageDTO(s)) });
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
    const access = await requireWorkspaceAccess(request, workspaceId, ['owner', 'admin', 'project_manager']);
    const body = await parseJson(request, stageCreateSchema);

    const lastStage = await ProjectStageModel.findOne({ projectId: project._id })
      .sort({ order: -1 })
      .select('order')
      .lean();
    const nextOrder = lastStage ? lastStage.order + 1 : 0;

    const stage = await ProjectStageModel.create({
      projectId: project._id,
      workspaceId: project.workspaceId,
      title: body.title,
      description: body.description,
      deadline: body.deadline,
      order: nextOrder,
      assigneeId: body.assigneeId ? new Types.ObjectId(body.assigneeId) : undefined,
      status: body.status,
      completedAt: body.status === 'completed' ? new Date() : undefined,
    });

    await logActivity(workspaceId, access.auth.userId, `added milestone "${stage.title}"`, 'stage', stage._id);
    await stage.populate('assigneeId', 'name email headline city avatar');

    return ok({ stage: stageDTO(stage.toObject()) }, undefined, 201);
  });
}
