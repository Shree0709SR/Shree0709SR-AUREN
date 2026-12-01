import type { NextRequest } from 'next/server';
import { Types } from 'mongoose';
import { requireUser } from '@/server/auth/session';
import { connectToDatabase } from '@/server/db/connection';
import { errors, handleRoute, ok } from '@/server/http';
import WorkspaceInvitationModel from '@/server/models/WorkspaceInvitation';
import WorkspaceModel from '@/server/models/Workspace';
import { invitationDTO } from '@/server/serialize';
import { notifyUsers } from '@/server/services';

export const dynamic = 'force-dynamic';

type Params = { params: Promise<{ invitationId: string }> };

export async function POST(request: NextRequest, { params }: Params) {
  return handleRoute(async () => {
    const { invitationId } = await params;
    const auth = await requireUser(request);
    await connectToDatabase();

    if (!Types.ObjectId.isValid(invitationId)) throw errors.notFound('Invitation');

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

    invitation.status = 'rejected';
    invitation.respondedAt = new Date();
    await invitation.save();

    const workspace = await WorkspaceModel.findById(invitation.workspaceId).lean();
    if (workspace) {
      await notifyUsers([String(invitation.invitedBy)], {
        type: 'invitation_rejected',
        title: `Invitation declined for ${workspace.name}`,
        body: `${auth.user.name} declined the invitation to join ${workspace.name}.`,
        href: `/work/${String(workspace._id)}?tab=invitations`,
        workspaceId: workspace._id,
      });
    }

    await invitation.populate('invitedBy', 'name email headline city avatar');
    return ok({ invitation: invitationDTO(invitation.toObject(), workspace?.name) });
  });
}
