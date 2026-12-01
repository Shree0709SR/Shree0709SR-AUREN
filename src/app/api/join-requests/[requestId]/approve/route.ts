import type { NextRequest } from 'next/server';
import { Types } from 'mongoose';
import { requireWorkspaceAccess } from '@/server/rbac';
import { connectToDatabase } from '@/server/db/connection';
import { errors, handleRoute, ok } from '@/server/http';
import WorkspaceJoinRequestModel from '@/server/models/WorkspaceJoinRequest';
import WorkspaceMembershipModel from '@/server/models/WorkspaceMembership';
import WorkspaceModel from '@/server/models/Workspace';
import { joinRequestDTO } from '@/server/serialize';
import { logActivity, notifyUsers } from '@/server/services';

export const dynamic = 'force-dynamic';

type Params = { params: Promise<{ requestId: string }> };

export async function POST(request: NextRequest, { params }: Params) {
  return handleRoute(async () => {
    const { requestId } = await params;
    await connectToDatabase();
    if (!Types.ObjectId.isValid(requestId)) throw errors.notFound('Join request');

    const joinReq = await WorkspaceJoinRequestModel.findById(requestId);
    if (!joinReq) throw errors.notFound('Join request');

    const access = await requireWorkspaceAccess(request, String(joinReq.workspaceId), ['owner', 'admin']);

    if (joinReq.status !== 'pending') {
      throw errors.conflict(`This join request has already been ${joinReq.status}.`);
    }

    await WorkspaceMembershipModel.updateOne(
      { workspaceId: joinReq.workspaceId, userId: joinReq.userId },
      { $set: { role: 'member', status: 'active', joinedAt: new Date() } },
      { upsert: true },
    );

    const activeCount = await WorkspaceMembershipModel.countDocuments({
      workspaceId: joinReq.workspaceId,
      status: 'active',
    });
    await WorkspaceModel.updateOne(
      { _id: joinReq.workspaceId },
      { $set: { memberCount: activeCount } },
    );

    joinReq.status = 'approved';
    joinReq.reviewedBy = new Types.ObjectId(access.auth.userId);
    joinReq.reviewedAt = new Date();
    await joinReq.save();

    await Promise.all([
      logActivity(joinReq.workspaceId, access.auth.userId, 'approved a join request', 'join_request', joinReq._id),
      notifyUsers([String(joinReq.userId)], {
        type: 'join_request_approved',
        title: `Request approved for ${String(access.workspace.name)}`,
        body: `Your request to join ${String(access.workspace.name)} was approved.`,
        href: `/work/${String(joinReq.workspaceId)}`,
        workspaceId: joinReq.workspaceId,
      }),
    ]);

    await joinReq.populate('userId', 'name email headline city avatar');
    await joinReq.populate('reviewedBy', 'name email headline city avatar');

    return ok({
      joinRequest: joinRequestDTO(joinReq.toObject(), String(access.workspace.name)),
      memberCount: activeCount,
    });
  });
}
