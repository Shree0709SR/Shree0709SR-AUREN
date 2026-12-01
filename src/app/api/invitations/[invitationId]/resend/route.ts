import { randomBytes } from 'node:crypto';
import type { NextRequest } from 'next/server';
import { Types } from 'mongoose';
import { sha256 } from '@/server/auth/session';
import { requireWorkspaceAccess } from '@/server/rbac';
import { connectToDatabase } from '@/server/db/connection';
import { errors, handleRoute, ok } from '@/server/http';
import WorkspaceInvitationModel from '@/server/models/WorkspaceInvitation';
import { invitationDTO } from '@/server/serialize';
import { notifyUsers } from '@/server/services';

export const dynamic = 'force-dynamic';

type Params = { params: Promise<{ invitationId: string }> };

export async function POST(request: NextRequest, { params }: Params) {
  return handleRoute(async () => {
    const { invitationId } = await params;
    await connectToDatabase();
    if (!Types.ObjectId.isValid(invitationId)) throw errors.notFound('Invitation');

    const invitation = await WorkspaceInvitationModel.findById(invitationId);
    if (!invitation) throw errors.notFound('Invitation');

    const access = await requireWorkspaceAccess(request, String(invitation.workspaceId), [
      'owner',
      'admin',
      'project_manager',
    ]);

    if (invitation.status === 'accepted' || invitation.status === 'revoked') {
      throw errors.conflict(`Cannot resend an invitation that is ${invitation.status}.`);
    }

    const rawToken = randomBytes(24).toString('hex');
    invitation.tokenHash = sha256(rawToken);
    invitation.status = 'pending';
    invitation.expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
    await invitation.save();

    if (invitation.userId) {
      await notifyUsers([String(invitation.userId)], {
        type: 'workspace_invitation',
        title: `Reminder: Invitation to ${String(access.workspace.name)}`,
        body: `${access.auth.user.name} resent your invitation to join as ${invitation.role.replace('_', ' ')}.`,
        href: '/work?tab=invitations',
        workspaceId: invitation.workspaceId,
      });
    }

    await invitation.populate('invitedBy', 'name email headline city avatar');
    return ok({
      invitation: invitationDTO(invitation.toObject(), String(access.workspace.name)),
      inviteToken: rawToken,
    });
  });
}
