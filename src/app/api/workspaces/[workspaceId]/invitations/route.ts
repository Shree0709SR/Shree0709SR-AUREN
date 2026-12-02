import { randomBytes } from 'node:crypto';
import type { NextRequest } from 'next/server';
import { Types } from 'mongoose';
import { sha256 } from '@/server/auth/session';
import { requireWorkspaceAccess } from '@/server/rbac';
import { connectToDatabase } from '@/server/db/connection';
import { errors, handleRoute, ok } from '@/server/http';
import UserModel from '@/server/models/User';
import WorkspaceInvitationModel from '@/server/models/WorkspaceInvitation';
import WorkspaceMembershipModel from '@/server/models/WorkspaceMembership';
import { invitationDTO } from '@/server/serialize';
import { logActivity, notifyUsers } from '@/server/services';
import { invitationCreateSchema, parseJson } from '@/server/validation';

export const dynamic = 'force-dynamic';

type Params = { params: Promise<{ workspaceId: string }> };

export async function GET(request: NextRequest, { params }: Params) {
  return handleRoute(async () => {
    const { workspaceId } = await params;
    await connectToDatabase();
    const access = await requireWorkspaceAccess(request, workspaceId, ['owner', 'admin', 'project_manager']);

    // Expire outdated pending invitations cleanly.
    await WorkspaceInvitationModel.updateMany(
      {
        workspaceId: new Types.ObjectId(workspaceId),
        status: 'pending',
        expiresAt: { $lte: new Date() },
      },
      { $set: { status: 'expired' } },
    );

    const docs = await WorkspaceInvitationModel.find({
      workspaceId: new Types.ObjectId(workspaceId),
    })
      .populate('invitedBy', 'name email headline city avatar')
      .populate('userId', 'name email headline city avatar')
      .sort({ createdAt: -1 })
      .lean();

    return ok({
      items: docs.map((d) =>
        invitationDTO({ ...d, invitee: d.userId }, String(access.workspace.name)),
      ),
    });
  });
}

export async function POST(request: NextRequest, { params }: Params) {
  return handleRoute(async () => {
    const { workspaceId } = await params;
    await connectToDatabase();
    const access = await requireWorkspaceAccess(request, workspaceId, ['owner', 'admin', 'project_manager']);
    const body = await parseJson(request, invitationCreateSchema);

    if (access.role === 'project_manager' && body.role === 'admin') {
      throw errors.forbidden('Project managers cannot invite workspace admins.');
    }

    const targetUser = body.userId
      ? await UserModel.findById(body.userId).lean()
      : await UserModel.findOne({ email: body.email }).lean();

    if (!targetUser) {
      throw errors.notFound('Target Growly user');
    }

    const existingMember = await WorkspaceMembershipModel.findOne({
      workspaceId: new Types.ObjectId(workspaceId),
      userId: targetUser._id,
      status: 'active',
    }).lean();
    if (existingMember) {
      throw errors.conflict('That user is already a member of this workspace.');
    }

    const duplicatePending = await WorkspaceInvitationModel.findOne({
      workspaceId: new Types.ObjectId(workspaceId),
      email: targetUser.email.toLowerCase(),
      status: 'pending',
      expiresAt: { $gt: new Date() },
    }).lean();
    if (duplicatePending) {
      throw errors.conflict('A pending invitation already exists for this user.');
    }

    const rawToken = randomBytes(24).toString('hex');
    const expiresAt = new Date(Date.now() + body.expiresInDays * 24 * 60 * 60 * 1000);

    const invitation = await WorkspaceInvitationModel.create({
      workspaceId: new Types.ObjectId(workspaceId),
      email: targetUser.email.toLowerCase(),
      userId: targetUser._id,
      role: body.role,
      message: body.message,
      tokenHash: sha256(rawToken),
      status: 'pending',
      expiresAt,
      invitedBy: new Types.ObjectId(access.auth.userId),
    });

    await Promise.all([
      logActivity(
        workspaceId,
        access.auth.userId,
        `invited ${targetUser.name} as ${body.role}`,
        'invitation',
        invitation._id,
      ),
      notifyUsers([String(targetUser._id)], {
        type: 'workspace_invitation',
        title: `Invitation to ${String(access.workspace.name)}`,
        body: `${access.auth.user.name} invited you to join as ${body.role.replace('_', ' ')}.`,
        href: '/work?tab=invitations',
        workspaceId,
      }),
    ]);

    const populated = await WorkspaceInvitationModel.findById(invitation._id)
      .populate('invitedBy', 'name email headline city avatar')
      .populate('userId', 'name email headline city avatar')
      .lean();

    return ok(
      {
        invitation: invitationDTO({ ...populated, invitee: populated?.userId }, String(access.workspace.name)),
        inviteToken: rawToken,
      },
      undefined,
      201,
    );
  });
}
