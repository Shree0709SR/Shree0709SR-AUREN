import type { NextRequest } from 'next/server';
import { Types } from 'mongoose';
import { requireWorkspaceAccess } from '@/server/rbac';
import { connectToDatabase } from '@/server/db/connection';
import { errors, handleRoute, ok } from '@/server/http';
import CommentModel from '@/server/models/Comment';
import DiscussionModel from '@/server/models/Discussion';
import { commentDTO } from '@/server/serialize';
import { logActivity, notifyUsers, resolveMentions } from '@/server/services';
import { commentSchema, parseJson } from '@/server/validation';

export const dynamic = 'force-dynamic';

type Params = { params: Promise<{ discussionId: string }> };

export async function GET(request: NextRequest, { params }: Params) {
  return handleRoute(async () => {
    const { discussionId } = await params;
    await connectToDatabase();
    if (!Types.ObjectId.isValid(discussionId)) throw errors.notFound('Discussion');

    const discussion = await DiscussionModel.findById(discussionId).lean();
    if (!discussion) throw errors.notFound('Discussion');

    await requireWorkspaceAccess(request, String(discussion.workspaceId));

    const comments = await CommentModel.find({
      workspaceId: discussion.workspaceId,
      targetType: 'discussion',
      targetId: discussion._id,
    })
      .populate('authorId', 'name email headline city avatar')
      .sort({ createdAt: 1 })
      .lean();

    return ok({ items: comments.map((c) => commentDTO(c)) });
  });
}

export async function POST(request: NextRequest, { params }: Params) {
  return handleRoute(async () => {
    const { discussionId } = await params;
    await connectToDatabase();
    if (!Types.ObjectId.isValid(discussionId)) throw errors.notFound('Discussion');

    const discussion = await DiscussionModel.findById(discussionId).lean();
    if (!discussion) throw errors.notFound('Discussion');

    const workspaceId = String(discussion.workspaceId);
    const access = await requireWorkspaceAccess(request, workspaceId, [
      'owner',
      'admin',
      'project_manager',
      'member',
    ]);

    const body = await parseJson(request, commentSchema);
    const mentions = await resolveMentions(body.body, discussion.workspaceId, body.mentions);

    const comment = await CommentModel.create({
      workspaceId: discussion.workspaceId,
      targetType: 'discussion',
      targetId: discussion._id,
      parentId: body.parentId ? new Types.ObjectId(body.parentId) : undefined,
      authorId: new Types.ObjectId(access.auth.userId),
      body: body.body,
      mentions: mentions.map((id) => new Types.ObjectId(id)),
    });

    await DiscussionModel.updateOne({ _id: discussion._id }, { $set: { updatedAt: new Date() } });

    const mentionTargets = mentions.filter((id) => id !== access.auth.userId);
    const creatorTarget =
      String(discussion.createdBy) !== access.auth.userId &&
      !mentionTargets.includes(String(discussion.createdBy))
        ? [String(discussion.createdBy)]
        : [];

    await Promise.all([
      logActivity(
        workspaceId,
        access.auth.userId,
        `replied in discussion "${discussion.title}"`,
        'discussion',
        discussion._id,
      ),
      notifyUsers(mentionTargets, {
        type: 'mention',
        title: `${access.auth.user.name} mentioned you`,
        body: `In "${discussion.title}": ${body.body.slice(0, 140)}`,
        href: `/work/${workspaceId}?tab=comms`,
        workspaceId,
      }),
      notifyUsers(creatorTarget, {
        type: 'comment',
        title: `New reply in ${discussion.title}`,
        body: `${access.auth.user.name}: ${body.body.slice(0, 140)}`,
        href: `/work/${workspaceId}?tab=comms`,
        workspaceId,
      }),
    ]);

    await comment.populate('authorId', 'name email headline city avatar');
    return ok({ comment: commentDTO(comment.toObject()) }, undefined, 201);
  });
}
