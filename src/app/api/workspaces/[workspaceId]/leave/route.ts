import type { NextRequest } from 'next/server';
import { Types } from 'mongoose';
import { requireWorkspaceAccess } from '@/server/rbac';
import { connectToDatabase } from '@/server/db/connection';
import { errors, handleRoute, ok } from '@/server/http';
import WorkspaceMembershipModel from '@/server/models/WorkspaceMembership';
import WorkspaceModel from '@/server/models/Workspace';
import { logActivity, notifyUsers } from '@/server/services';

export const dynamic = 'force-dynamic';

type Params = { params: Promise<{ workspaceId: string }> };

export async function POST(request: NextRequest, { params }: Params) {
  return handleRoute(async () => {
    const { workspaceId } = await params;
    await connectToDatabase();
    const access = await requireWorkspaceAccess(request, workspaceId);

    if (access.role === 'owner') {
      throw errors.badRequest('Transfer workspace ownership before leaving this workspace.');
    }

    await WorkspaceMembershipModel.updateOne(
      {
        workspaceId: new Types.ObjectId(workspaceId),
        userId: new Types.ObjectId(access.auth.userId),
      },
      { $set: { status: 'left' } },
    );

    const activeCount = await WorkspaceMembershipModel.countDocuments({
      workspaceId: new Types.ObjectId(workspaceId),
      status: 'active',
    });
    await WorkspaceModel.updateOne(
      { _id: new Types.ObjectId(workspaceId) },
      { $set: { memberCount: activeCount } },
    );

    await Promise.all([
      logActivity(workspaceId, access.auth.userId, 'left the workspace', 'workspace', workspaceId),
      notifyUsers([String(access.workspace.ownerId)], {
        type: 'member_role_changed',
        title: `${access.auth.user.name} left ${String(access.workspace.name)}`,
        body: 'A workspace member has left the workspace.',
        href: `/work/${workspaceId}?tab=members`,
        workspaceId,
      }),
    ]);

    return ok({ left: true, workspaceId });
  });
}
