import type { NextRequest } from 'next/server';
import { Types } from 'mongoose';
import { requireUser } from '@/server/auth/session';
import { connectToDatabase } from '@/server/db/connection';
import { handleRoute, ok } from '@/server/http';
import WorkspaceInvitationModel from '@/server/models/WorkspaceInvitation';
import { invitationDTO } from '@/server/serialize';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  return handleRoute(async () => {
    const auth = await requireUser(request);
    await connectToDatabase();

    const userObjectId = new Types.ObjectId(auth.userId);
    const now = new Date();

    await WorkspaceInvitationModel.updateMany(
      {
        $or: [{ userId: userObjectId }, { email: auth.user.email.toLowerCase() }],
        status: 'pending',
        expiresAt: { $lte: now },
      },
      { $set: { status: 'expired' } },
    );

    const docs = await WorkspaceInvitationModel.find({
      $or: [{ userId: userObjectId }, { email: auth.user.email.toLowerCase() }],
    })
      .populate('invitedBy', 'name email headline city avatar')
      .populate('workspaceId', 'name')
      .sort({ createdAt: -1 })
      .lean();

    return ok({
      items: docs.map((inv) => {
        const ws = inv.workspaceId as unknown as { _id?: Types.ObjectId; name?: string } | null;
        return invitationDTO(
          { ...inv, workspaceId: ws?._id ?? inv.workspaceId },
          ws?.name,
        );
      }),
    });
  });
}
