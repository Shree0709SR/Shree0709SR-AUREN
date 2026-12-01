import type { NextRequest } from 'next/server';
import { Types } from 'mongoose';
import { requireWorkspaceAccess } from '@/server/rbac';
import { connectToDatabase } from '@/server/db/connection';
import { errors, handleRoute, ok } from '@/server/http';
import WorkspaceMembershipModel from '@/server/models/WorkspaceMembership';
import WorkspaceModel from '@/server/models/Workspace';
import { logActivity, notifyUsers } from '@/server/services';
import { parseJson, transferOwnershipSchema } from '@/server/validation';

export const dynamic = 'force-dynamic';

type Params = { params: Promise<{ workspaceId: string }> };

export async function POST(request: NextRequest, { params }: Params) {
  return handleRoute(async () => {
    const { workspaceId } = await params;
    await connectToDatabase();
    const access = await requireWorkspaceAccess(request, workspaceId, ['owner']);
    const { targetMemberId } = await parseJson(request, transferOwnershipSchema);

    const targetMembership = await WorkspaceMembershipModel.findOne({
      _id: new Types.ObjectId(targetMemberId),
      workspaceId: new Types.ObjectId(workspaceId),
      status: 'active',
    });
    if (!targetMembership) throw errors.notFound('Target workspace member');

    if (String(targetMembership.userId) === access.auth.userId) {
      throw errors.badRequest('You are already the workspace owner.');
    }

    await Promise.all([
      WorkspaceMembershipModel.updateOne(
        { _id: targetMembership._id },
        { $set: { role: 'owner' } },
      ),
      WorkspaceMembershipModel.updateOne(
        {
          workspaceId: new Types.ObjectId(workspaceId),
          userId: new Types.ObjectId(access.auth.userId),
        },
        { $set: { role: 'admin' } },
      ),
      WorkspaceModel.updateOne(
        { _id: new Types.ObjectId(workspaceId) },
        { $set: { ownerId: targetMembership.userId } },
      ),
    ]);

    await Promise.all([
      logActivity(
        workspaceId,
        access.auth.userId,
        'transferred workspace ownership',
        'workspace',
        workspaceId,
      ),
      notifyUsers([String(targetMembership.userId)], {
        type: 'member_role_changed',
        title: `You are now owner of ${String(access.workspace.name)}`,
        body: `${access.auth.user.name} transferred workspace ownership to you.`,
        href: `/work/${workspaceId}?tab=members`,
        workspaceId,
      }),
    ]);

    return ok({ transferred: true, newOwnerId: String(targetMembership.userId) });
  });
}
