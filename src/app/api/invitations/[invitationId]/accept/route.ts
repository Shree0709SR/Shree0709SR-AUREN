import type { NextRequest } from 'next/server';
import { Types } from 'mongoose';
import { requireUser, sha256 } from '@/server/auth/session';
import { connectToDatabase } from '@/server/db/connection';
import { errors, handleRoute, ok } from '@/server/http';
import WorkspaceInvitationModel from '@/server/models/WorkspaceInvitation';
import WorkspaceMembershipModel from '@/server/models/WorkspaceMembership';
import WorkspaceModel from '@/server/models/Workspace';
import { invitationDTO } from '@/server/serialize';
import { logActivity, notifyUsers } from '@/server/services';
import { invitationActionSchema } from '@/server/validation';

export const dynamic = 'force-dynamic';

type Params = { params: Promise<{ invitationId: string }> };

export async function POST(request: NextRequest, { params }: Params) {
  return handleRoute(async () => {
    const { invitationId } = await params;
    const auth = await requireUser(request);
    await connectToDatabase();

    if (!Types.ObjectId.isValid(invitationId)) throw errors.notFound('Invitation');

    let token: string | undefined;
    try {
      const raw = await request.json();
      const parsed = invitationActionSchema.parse(raw);
      token = parsed.token;
    } catch {
      token = undefined;
    }

    const invitation = await WorkspaceInvitationModel.findById(invitationId);
    if (!invitation) throw errors.notFound('Invitation');

    const matchesRecipient =
      (invitation.userId && String(invitation.userId) === auth.userId) ||
      invitation.email.toLowerCase() === auth.user.email.toLowerCase();

    if (!matchesRecipient) {
      throw errors.forbidden('This invitation does not belong to your account.');
    }

    if (invitation.status !== 'pending') {
      throw errors.conflict(`This invitation has already been ${invitation.status}.`);
    }

    if (invitation.expiresAt.getTime() <= Date.now()) {
      invitation.status = 'expired';
      await invitation.save();
      throw errors.badRequest('This invitation has expired.');
    }

    if (token && sha256(token) !== invitation.tokenHash) {
      throw errors.badRequest('Invalid invitation token.');
    }

    const workspace = await WorkspaceModel.findById(invitation.workspaceId).lean();
    if (!workspace) throw errors.notFound('Workspace');

    await WorkspaceMembershipModel.updateOne(
      {
        workspaceId: invitation.workspaceId,
        userId: new Types.ObjectId(auth.userId),
      },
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
      logActivity(
        invitation.workspaceId,
        auth.userId,
        'accepted workspace invitation',
        'invitation',
        invitation._id,
      ),
      notifyUsers([String(workspace.ownerId), String(invitation.invitedBy)], {
        type: 'invitation_accepted',
        title: `${auth.user.name} joined ${workspace.name}`,
        body: `Your invitation to ${workspace.name} was accepted.`,
        href: `/work/${String(workspace._id)}?tab=members`,
        workspaceId: workspace._id,
      }),
    ]);

    await invitation.populate('invitedBy', 'name email headline city avatar');

    return ok({
      invitation: invitationDTO(invitation.toObject(), workspace.name),
      workspaceId: String(workspace._id),
      memberCount: activeCount,
    });
  });
}
