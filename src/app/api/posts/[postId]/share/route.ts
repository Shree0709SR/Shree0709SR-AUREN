import type { NextRequest } from 'next/server';
import { Types } from 'mongoose';
import { z } from 'zod';
import { requireUser } from '@/server/auth/session';
import { connectToDatabase } from '@/server/db/connection';
import { errors, handleRoute, ok } from '@/server/http';
import ConnectionModel from '@/server/models/Connection';
import DirectMessageModel from '@/server/models/DirectMessage';
import NotificationModel from '@/server/models/Notification';
import PostModel from '@/server/models/Post';
import UserFollowModel from '@/server/models/UserFollow';
import { objectId, parseJson } from '@/server/validation';

export const dynamic = 'force-dynamic';

type Params = { params: Promise<{ postId: string }> };

const shareSchema = z.object({
  recipientIds: z.array(objectId).min(1, 'Select at least one accepted connection.').max(20),
  message: z.string().trim().max(1000).optional(),
});

export async function POST(request: NextRequest, { params }: Params) {
  return handleRoute(async () => {
    const { postId } = await params;
    const auth = await requireUser(request);
    const body = await parseJson(request, shareSchema);
    await connectToDatabase();

    if (!Types.ObjectId.isValid(postId)) throw errors.notFound('Post');
    const post = await PostModel.findById(postId).lean();
    if (!post) throw errors.notFound('Post');

    const authorId = String(post.authorId);
    if (post.visibility === 'private') {
      throw errors.forbidden('Private posts cannot be shared with other users.');
    }

    const userObjId = new Types.ObjectId(auth.userId);
    if (post.visibility === 'followers' && authorId !== auth.userId) {
      const follows = await UserFollowModel.exists({ followerId: userObjId, followingId: post.authorId });
      if (!follows) throw errors.forbidden('You do not have permission to share this followers-only post.');
    }
    if (post.visibility === 'connections' && authorId !== auth.userId) {
      const connected = await ConnectionModel.exists({
        status: 'accepted',
        $or: [
          { requesterId: userObjId, recipientId: post.authorId },
          { requesterId: post.authorId, recipientId: userObjId },
        ],
      });
      if (!connected) throw errors.forbidden('You do not have permission to share this connections-only post.');
    }

    // Verify every recipient is an accepted mutual connection of the sharer
    const uniqueRecipients = [...new Set(body.recipientIds)].filter((id) => id !== auth.userId);
    if (uniqueRecipients.length === 0) {
      throw errors.badRequest('Select at least one valid connection.');
    }

    const acceptedConns = await ConnectionModel.find({
      status: 'accepted',
      $or: [
        { requesterId: userObjId, recipientId: { $in: uniqueRecipients.map((id) => new Types.ObjectId(id)) } },
        { recipientId: userObjId, requesterId: { $in: uniqueRecipients.map((id) => new Types.ObjectId(id)) } },
      ],
    }).lean();

    const acceptedSet = new Set(
      acceptedConns.map((c) => (String(c.requesterId) === auth.userId ? String(c.recipientId) : String(c.requesterId)))
    );

    const unauthorized = uniqueRecipients.filter((id) => !acceptedSet.has(id));
    if (unauthorized.length > 0) {
      throw errors.forbidden('Posts can only be shared with accepted mutual connections.');
    }

    // Enforce original post visibility for recipients if connections-only/followers-only
    if (post.visibility === 'connections') {
      const authorConns = await ConnectionModel.find({
        status: 'accepted',
        $or: [
          { requesterId: post.authorId, recipientId: { $in: uniqueRecipients.map((id) => new Types.ObjectId(id)) } },
          { recipientId: post.authorId, requesterId: { $in: uniqueRecipients.map((id) => new Types.ObjectId(id)) } },
        ],
      }).lean();
      const authorConnSet = new Set(
        authorConns.map((c) => (String(c.requesterId) === authorId ? String(c.recipientId) : String(c.requesterId)))
      );
      const blockedRecip = uniqueRecipients.find((id) => id !== authorId && !authorConnSet.has(id));
      if (blockedRecip) {
        throw errors.forbidden('This connections-only post cannot be shared with users outside the author’s connections.');
      }
    }

    const postLink = `/home/post/${postId}`;
    const preview = (post.title ? `${post.title} — ` : '') + post.content.slice(0, 120);
    const noteText = body.message?.trim()
      ? `${body.message.trim()}\n\nShared post: ${preview}\nLink: ${postLink}`
      : `Shared a Growly post with you: ${preview}\nLink: ${postLink}`;

    await Promise.all([
      DirectMessageModel.insertMany(
        uniqueRecipients.map((rid) => ({
          senderId: userObjId,
          recipientId: new Types.ObjectId(rid),
          content: noteText,
          isRead: false,
          isDemo: Boolean(auth.user.isDemo),
        }))
      ),
      NotificationModel.insertMany(
        uniqueRecipients.map((rid) => ({
          userId: new Types.ObjectId(rid),
          type: 'post_shared',
          title: `${auth.user.name} shared a post with you`,
          body: body.message?.trim() || preview,
          href: postLink,
          isDemo: Boolean(auth.user.isDemo),
        }))
      ),
      PostModel.updateOne({ _id: post._id }, { $inc: { shareCount: uniqueRecipients.length } }),
    ]);

    const updated = await PostModel.findById(post._id).select('shareCount').lean();
    return ok({
      sharedToCount: uniqueRecipients.length,
      shareCount: updated?.shareCount ?? post.shareCount + uniqueRecipients.length,
      postUrl: postLink,
    });
  });
}
