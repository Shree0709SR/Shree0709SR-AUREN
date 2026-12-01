import type { NextRequest } from 'next/server';
import { Types } from 'mongoose';
import { requireWorkspaceAccess } from '@/server/rbac';
import { connectToDatabase } from '@/server/db/connection';
import { errors, handleRoute, ok } from '@/server/http';
import CommentModel from '@/server/models/Comment';
import DiscussionModel from '@/server/models/Discussion';

export const dynamic = 'force-dynamic';

type Params = { params: Promise<{ discussionId: string }> };

export async function DELETE(request: NextRequest, { params }: Params) {
  return handleRoute(async () => {
    const { discussionId } = await params;
    await connectToDatabase();
    if (!Types.ObjectId.isValid(discussionId)) throw errors.notFound('Discussion');

    const discussion = await DiscussionModel.findById(discussionId).lean();
    if (!discussion) throw errors.notFound('Discussion');

    const access = await requireWorkspaceAccess(request, String(discussion.workspaceId));
    const isCreator = String(discussion.createdBy) === access.auth.userId;
    if (!isCreator && !access.permissions.canManageWorkspace) {
      throw errors.forbidden('You cannot delete this discussion.');
    }

    await Promise.all([
      CommentModel.deleteMany({ targetType: 'discussion', targetId: discussion._id }),
      DiscussionModel.deleteOne({ _id: discussion._id }),
    ]);

    return ok({ deleted: true, discussionId });
  });
}
