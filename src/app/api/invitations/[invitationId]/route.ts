import type { NextRequest } from 'next/server';
import { Types } from 'mongoose';
import { requireWorkspaceAccess } from '@/server/rbac';
import { connectToDatabase } from '@/server/db/connection';
import { errors, handleRoute, ok } from '@/server/http';
import WorkspaceInvitationModel from '@/server/models/WorkspaceInvitation';
import { logActivity } from '@/server/services';

export const dynamic = 'force-dynamic';

type Params = { params: Promise<{ invitationId: string }> };

export async function DELETE(request: NextRequest, { params }: Params) {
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

    if (invitation.status !== 'pending') {
      throw errors.conflict(`Only pending invitations can be revoked.`);
    }

    invitation.status = 'revoked';
    invitation.respondedAt = new Date();
    await invitation.save();

    await logActivity(
      invitation.workspaceId,
      access.auth.userId,
      `revoked invitation for ${invitation.email}`,
      'invitation',
      invitation._id,
    );

    return ok({ revoked: true, invitationId });
  });
}
