import type { NextRequest } from 'next/server';
import { Types } from 'mongoose';
import { requireWorkspaceAccess } from '@/server/rbac';
import { connectToDatabase } from '@/server/db/connection';
import { errors, handleRoute, ok } from '@/server/http';
import ProjectModel from '@/server/models/Project';
import ProjectStageModel from '@/server/models/ProjectStage';
import { stageDTO } from '@/server/serialize';
import { parseJson, stageReorderSchema } from '@/server/validation';

export const dynamic = 'force-dynamic';

type Params = { params: Promise<{ projectId: string }> };

export async function PATCH(request: NextRequest, { params }: Params) {
  return handleRoute(async () => {
    const { projectId } = await params;
    await connectToDatabase();
    if (!Types.ObjectId.isValid(projectId)) throw errors.notFound('Project');

    const project = await ProjectModel.findById(projectId).lean();
    if (!project) throw errors.notFound('Project');

    await requireWorkspaceAccess(request, String(project.workspaceId), ['owner', 'admin', 'project_manager']);
    const { stages } = await parseJson(request, stageReorderSchema);

    await Promise.all(
      stages.map((item) =>
        ProjectStageModel.updateOne(
          { _id: new Types.ObjectId(item.id), projectId: project._id },
          { $set: { order: item.order } },
        ),
      ),
    );

    const updated = await ProjectStageModel.find({ projectId: project._id })
      .populate('assigneeId', 'name email headline city avatar')
      .sort({ order: 1 })
      .lean();

    return ok({ items: updated.map((s) => stageDTO(s)) });
  });
}
