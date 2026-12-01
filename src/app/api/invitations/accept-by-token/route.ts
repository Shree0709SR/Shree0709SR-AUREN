import type { NextRequest } from 'next/server';
import { Types } from 'mongoose';
import { z } from 'zod';
import { requireUser, sha256 } from '@/server/auth/session';
import { connectToDatabase } from '@/server/db/connection';
import { errors, handleRoute, ok } from '@/server/http';
import WorkspaceInvitationModel from '@/server/models/WorkspaceInvitation';
import WorkspaceMembershipModel from '@/server/models/WorkspaceMembership';
import WorkspaceModel from '@/server/models/Workspace';
import { invitationDTO } from '@/server/serialize';
import { logActivity, notifyUsers } from '@/server/services';
import { parseJson } from '@/server/validation';

export const dynamic = 'force-dynamic';

const tokenSchema = z.object({ token: z.string().min(20, 'Invalid invitation token.') });

export async function POST(request: NextRequest) {
  return handleRoute(async () => {
    const auth = await requireUser(request);
    const { token } = await parseJson(request, tokenSchema);
    await connectToDatabase();

    const invitation = await WorkspaceInvitationModel.findOne({ tokenHash: sha256(token) });
    if (!invitation) throw errors.notFound('Invitation');

    const matchesRecipient =
      (invitation.userId && String(invitation.userId) === auth.userId) ||
      invitation.email.toLowerCase() === auth.user.email.toLowerCase();

    if (!matchesRecipient) {
      throw errors.forbidden('This invitation link is for a different email account.');
    }

    if (invitation.status !== 'pending') {
      throw errors.conflict(`This invitation has already been ${invitation.status}.`);
    }

    if (invitation.expiresAt.getTime() <= Date.now()) {
      invitation.status = 'expired';
      await invitation.save();
      throw errors.badRequest('This invitation link has expired.');
    }

    const workspace = await WorkspaceModel.findById(invitation.workspaceId).lean();
    if (!workspace) throw errors.notFound('Workspace');

    await WorkspaceMembershipModel.updateOne(
      { workspaceId: invitation.workspaceId, userId: new Types.ObjectId(auth.userId) },
      {
        $set: {
          role: invitation.role,
          status: 'active',
          joinedAt: new Date(),
          invitedBy: invitation.invitedBy,
        },
      },
      { upsert: true },
    );

    const activeCount = await WorkspaceMembershipModel.countDocuments({
      workspaceId: invitation.workspaceId,
      status: 'active',
    });
    await WorkspaceModel.updateOne(
      { _id: invitation.workspaceId },
      { $set: { memberCount: activeCount } },
    );

    invitation.status = 'accepted';
    invitation.respondedAt = new Date();
    invitation.userId = new Types.ObjectId(auth.userId);
    await invitation.save();

    await Promise.all([
      logActivity(invitation.workspaceId, auth.userId, 'accepted invitation via link', 'invitation', invitation._id),
      notifyUsers([String(workspace.ownerId), String(invitation.invitedBy)], {
        type: 'invitation_accepted',
        title: `${auth.user.name} joined ${workspace.name}`,
        body: 'An invitation link was accepted.',
        href: `/work/${String(workspace._id)}?tab=members`,
        workspaceId: workspace._id,
      }),
    ]);

    await invitation.populate('invitedBy', 'name email headline city avatar');
    return ok({
      invitation: invitationDTO(invitation.toObject(), workspace.name),
      workspaceId: String(workspace._id),
    });
  });
}
