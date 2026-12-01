import type { NextRequest } from 'next/server';
import { Types } from 'mongoose';
import { requireWorkspaceAccess, requireWorkspaceRead } from '@/server/rbac';
import { connectToDatabase } from '@/server/db/connection';
import { errors, handleRoute, ok } from '@/server/http';
import ProjectModel from '@/server/models/Project';
import WorkspaceJoinRequestModel from '@/server/models/WorkspaceJoinRequest';
import WorkspaceMembershipModel from '@/server/models/WorkspaceMembership';
import WorkspaceModel from '@/server/models/Workspace';
import { workspaceDTO } from '@/server/serialize';
import { deleteWorkspaceCascade, logActivity } from '@/server/services';
import { parseJson, workspaceUpdateSchema } from '@/server/validation';

export const dynamic = 'force-dynamic';

type Params = { params: Promise<{ workspaceId: string }> };

export async function GET(request: NextRequest, { params }: Params) {
  return handleRoute(async () => {
    const { workspaceId } = await params;
    await connectToDatabase();
    const access = await requireWorkspaceRead(request, workspaceId);

    const wsObjectId = new Types.ObjectId(workspaceId);
    const [workspace, memberCount, projectCount] = await Promise.all([
      WorkspaceModel.findById(wsObjectId).lean(),
      WorkspaceMembershipModel.countDocuments({ workspaceId: wsObjectId, status: 'active' }),
      ProjectModel.countDocuments({ workspaceId: wsObjectId }),
    ]);

    if (!workspace) throw errors.notFound('Workspace');

    let hasPendingJoinRequest = false;
    if (!access) {
      // Signed-in non-member viewing a public workspace: check if they already requested to join.
      const { getAuthContext } = await import('@/server/auth/session');
      const auth = await getAuthContext(request);
      if (auth) {
        hasPendingJoinRequest = Boolean(
          await WorkspaceJoinRequestModel.exists({
            workspaceId: wsObjectId,
            userId: new Types.ObjectId(auth.userId),
            status: 'pending',
          }),
        );
      }
    }

    return ok({
      workspace: workspaceDTO(workspace, access?.role, { memberCount, projectCount }),
      isMember: Boolean(access),
      hasPendingJoinRequest,
    });
  });
}

export async function PATCH(request: NextRequest, { params }: Params) {
  return handleRoute(async () => {
    const { workspaceId } = await params;
    await connectToDatabase();
    const access = await requireWorkspaceAccess(request, workspaceId, ['owner', 'admin']);
    const body = await parseJson(request, workspaceUpdateSchema);

    if (body.name) {
      const escaped = body.name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const conflict = await WorkspaceModel.findOne({
        _id: { $ne: new Types.ObjectId(workspaceId) },
        ownerId: new Types.ObjectId(String(access.workspace.ownerId)),
        name: new RegExp(`^${escaped}$`, 'i'),
        status: 'active',
      }).lean();
      if (conflict) {
        throw errors.conflict('Another active workspace already uses that name.');
      }
    }

    const updated = await WorkspaceModel.findByIdAndUpdate(
      workspaceId,
      { $set: body },
      { new: true, runValidators: true },
    ).lean();

    if (!updated) throw errors.notFound('Workspace');

    await logActivity(workspaceId, access.auth.userId, 'updated workspace details', 'workspace', workspaceId);

    return ok({ workspace: workspaceDTO(updated, access.role) });
  });
}

export async function DELETE(request: NextRequest, { params }: Params) {
  return handleRoute(async () => {
    const { workspaceId } = await params;
    await connectToDatabase();
    await requireWorkspaceAccess(request, workspaceId, ['owner']);
    await deleteWorkspaceCascade(workspaceId);
    return ok({ deleted: true, workspaceId });
  });
}
