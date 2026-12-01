import type { NextRequest } from 'next/server';
import { Types } from 'mongoose';
import { requireWorkspaceAccess } from '@/server/rbac';
import { connectToDatabase } from '@/server/db/connection';
import { errors, handleRoute, ok } from '@/server/http';
import ProjectStageModel from '@/server/models/ProjectStage';
import { stageDTO } from '@/server/serialize';
import { logActivity } from '@/server/services';
import { parseJson, stageUpdateSchema } from '@/server/validation';

export const dynamic = 'force-dynamic';

type Params = { params: Promise<{ stageId: string }> };

export async function PATCH(request: NextRequest, { params }: Params) {
  return handleRoute(async () => {
    const { stageId } = await params;
    await connectToDatabase();
    if (!Types.ObjectId.isValid(stageId)) throw errors.notFound('Milestone');

    const existing = await ProjectStageModel.findById(stageId).lean();
    if (!existing) throw errors.notFound('Milestone');

    const workspaceId = String(existing.workspaceId);
    const access = await requireWorkspaceAccess(request, workspaceId, ['owner', 'admin', 'project_manager']);
    const body = await parseJson(request, stageUpdateSchema);

    const updates: Record<string, unknown> = { ...body };
    if (body.status === 'completed' && existing.status !== 'completed') {
      updates.completedAt = new Date();
    } else if (body.status && body.status !== 'completed') {
      updates.completedAt = null;
    }

    const updated = await ProjectStageModel.findByIdAndUpdate(
      stageId,
      { $set: updates },
      { new: true, runValidators: true },
    )
      .populate('assigneeId', 'name email headline city avatar')
      .lean();

    if (!updated) throw errors.notFound('Milestone');

    await logActivity(
      workspaceId,
      access.auth.userId,
      body.status === 'completed' ? `completed milestone "${updated.title}"` : `updated milestone "${updated.title}"`,
      'stage',
      updated._id,
    );

    return ok({ stage: stageDTO(updated) });
  });
}

export async function DELETE(request: NextRequest, { params }: Params) {
  return handleRoute(async () => {
    const { stageId } = await params;
    await connectToDatabase();
    if (!Types.ObjectId.isValid(stageId)) throw errors.notFound('Milestone');

    const existing = await ProjectStageModel.findById(stageId).lean();
    if (!existing) throw errors.notFound('Milestone');

    const workspaceId = String(existing.workspaceId);
    const access = await requireWorkspaceAccess(request, workspaceId, ['owner', 'admin', 'project_manager']);

    await ProjectStageModel.deleteOne({ _id: existing._id });
    await logActivity(workspaceId, access.auth.userId, `removed milestone "${existing.title}"`, 'stage', existing._id);

    return ok({ deleted: true, stageId });
  });
}
