import type { NextRequest } from 'next/server';
import { Types } from 'mongoose';
import { requireUser } from '@/server/auth/session';
import { requireWorkspaceAccess } from '@/server/rbac';
import { connectToDatabase } from '@/server/db/connection';
import { errors, handleRoute, ok } from '@/server/http';
import WorkspaceJoinRequestModel from '@/server/models/WorkspaceJoinRequest';
import WorkspaceMembershipModel from '@/server/models/WorkspaceMembership';
import WorkspaceModel from '@/server/models/Workspace';
import { joinRequestDTO } from '@/server/serialize';
import { logActivity, notifyUsers } from '@/server/services';
import { joinRequestSchema, parseJson } from '@/server/validation';

export const dynamic = 'force-dynamic';

type Params = { params: Promise<{ workspaceId: string }> };

export async function GET(request: NextRequest, { params }: Params) {
  return handleRoute(async () => {
    const { workspaceId } = await params;
    await connectToDatabase();
    const access = await requireWorkspaceAccess(request, workspaceId, ['owner', 'admin']);

    const docs = await WorkspaceJoinRequestModel.find({
      workspaceId: new Types.ObjectId(workspaceId),
    })
      .populate('userId', 'name email headline city avatar')
      .populate('reviewedBy', 'name email headline city avatar')
      .sort({ createdAt: -1 })
      .lean();

    return ok({
      items: docs.map((d) => joinRequestDTO(d, String(access.workspace.name))),
    });
  });
}

export async function POST(request: NextRequest, { params }: Params) {
  return handleRoute(async () => {
    const { workspaceId } = await params;
    const auth = await requireUser(request);
    await connectToDatabase();

    if (!Types.ObjectId.isValid(workspaceId)) throw errors.notFound('Workspace');
    const workspace = await WorkspaceModel.findById(workspaceId).lean();
    if (!workspace) throw errors.notFound('Workspace');

    if (workspace.visibility !== 'public') {
      throw errors.forbidden('Join requests are only allowed for public workspaces.');
    }

    const existingMember = await WorkspaceMembershipModel.findOne({
      workspaceId: new Types.ObjectId(workspaceId),
      userId: new Types.ObjectId(auth.userId),
      status: 'active',
    }).lean();
    if (existingMember) {
      throw errors.conflict('You are already a member of this workspace.');
    }

    const duplicatePending = await WorkspaceJoinRequestModel.findOne({
      workspaceId: new Types.ObjectId(workspaceId),
      userId: new Types.ObjectId(auth.userId),
      status: 'pending',
    }).lean();
    if (duplicatePending) {
      throw errors.conflict('You already have a pending join request for this workspace.');
    }

    let message: string | undefined;
    try {
      const parsed = await parseJson(request, joinRequestSchema);
      message = parsed.message;
    } catch {
      message = undefined;
    }

    const joinReq = await WorkspaceJoinRequestModel.create({
      workspaceId: new Types.ObjectId(workspaceId),
      userId: new Types.ObjectId(auth.userId),
      message,
      status: 'pending',
    });

    const admins = await WorkspaceMembershipModel.find({
      workspaceId: new Types.ObjectId(workspaceId),
      role: { $in: ['owner', 'admin'] },
      status: 'active',
    }).select('userId').lean();

    await Promise.all([
      logActivity(workspaceId, auth.userId, 'requested to join the workspace', 'join_request', joinReq._id),
      notifyUsers(
        admins.map((a) => String(a.userId)),
        {
          type: 'join_request',
          title: `Join request for ${workspace.name}`,
          body: `${auth.user.name} requested to join ${workspace.name}.`,
          href: `/work/${workspaceId}?tab=invitations`,
          workspaceId,
        },
      ),
    ]);

    await joinReq.populate('userId', 'name email headline city avatar');
    return ok({ joinRequest: joinRequestDTO(joinReq.toObject(), workspace.name) }, undefined, 201);
  });
}
