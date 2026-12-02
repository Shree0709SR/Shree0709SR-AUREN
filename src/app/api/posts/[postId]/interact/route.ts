import type { NextRequest } from 'next/server';
import { Types } from 'mongoose';
import { z } from 'zod';
import { requireUser } from '@/server/auth/session';
import { connectToDatabase } from '@/server/db/connection';
import { errors, handleRoute, ok } from '@/server/http';
import PostModel from '@/server/models/Post';
import { PostCommentModel, PostLikeModel, PostReportModel, PostSaveModel } from '@/server/models/PostEngagement';
import ConnectionModel from '@/server/models/Connection';
import UserFollowModel from '@/server/models/UserFollow';
import { notifyUsers } from '@/server/services';
import { parseJson } from '@/server/validation';

export const dynamic = 'force-dynamic';

type Params = { params: Promise<{ postId: string }> };

const interactSchema = z.object({
  action: z.enum(['like', 'save', 'comment', 'share', 'report']),
  body: z.string().trim().max(4000).optional(),
  parentId: z.string().regex(/^[a-f\d]{24}$/i).optional(),
  reason: z.string().trim().max(1000).optional(),
});

export async function POST(request: NextRequest, { params }: Params) {
  return handleRoute(async () => {
    const { postId } = await params;
    const auth = await requireUser(request);
    await connectToDatabase();
    if (!Types.ObjectId.isValid(postId)) throw errors.notFound('Post');

    const post = await PostModel.findById(postId);
    if (!post) throw errors.notFound('Post');

    const userObjId = new Types.ObjectId(auth.userId);
    if (String(post.authorId) !== auth.userId) {
      if (post.visibility === 'private') {
        throw errors.forbidden('You do not have access to this private post.');
      }
      if (post.visibility === 'followers') {
        const follows = await UserFollowModel.exists({ followerId: userObjId, followingId: post.authorId });
        if (!follows) throw errors.forbidden('You do not have access to this followers-only post.');
      }
      if (post.visibility === 'connections') {
        const connected = await ConnectionModel.exists({
          status: 'accepted',
          $or: [
            { requesterId: userObjId, recipientId: post.authorId },
            { requesterId: post.authorId, recipientId: userObjId },
          ],
        });
        if (!connected) throw errors.forbidden('You do not have access to this connections-only post.');
      }
    }

    const body = await parseJson(request, interactSchema);

    if (body.action === 'like') {
      const existing = await PostLikeModel.findOne({ postId: post._id, userId: userObjId });
      let liked = false;
      if (existing) {
        await PostLikeModel.deleteOne({ _id: existing._id });
      } else {
        await PostLikeModel.create({ postId: post._id, userId: userObjId });
        liked = true;
        if (String(post.authorId) !== auth.userId) {
          await notifyUsers([String(post.authorId)], {
            type: 'post_like',
            title: `${auth.user.name} liked your post`,
            body: post.content.slice(0, 100),
            href: `/home/post/${postId}`,
          });
        }
      }
      post.likeCount = await PostLikeModel.countDocuments({ postId: post._id });
      await post.save();
      return ok({ liked, likeCount: post.likeCount });
    }

    if (body.action === 'save') {
      const existing = await PostSaveModel.findOne({ postId: post._id, userId: userObjId });
      let saved = false;
      if (existing) {
        await PostSaveModel.deleteOne({ _id: existing._id });
      } else {
        await PostSaveModel.create({ postId: post._id, userId: userObjId });
        saved = true;
      }
      return ok({ saved });
    }

    if (body.action === 'share') {
      post.shareCount += 1;
      await post.save();
      return ok({ shareCount: post.shareCount });
    }

    if (body.action === 'report') {
      if (!body.reason?.trim()) throw errors.badRequest('Provide a reason for reporting.');
      await PostReportModel.updateOne(
        { postId: post._id, reporterId: userObjId },
        { $set: { reason: body.reason.trim(), status: 'open' } },
        { upsert: true },
      );
      return ok({ reported: true });
    }

    // comment
    if (!body.body?.trim()) throw errors.badRequest('Write a comment first.');
    const comment = await PostCommentModel.create({
      postId: post._id,
      authorId: userObjId,
      parentId: body.parentId ? new Types.ObjectId(body.parentId) : undefined,
      body: body.body.trim(),
    });
    post.commentCount = await PostCommentModel.countDocuments({ postId: post._id });
    await post.save();

    if (String(post.authorId) !== auth.userId) {
      await notifyUsers([String(post.authorId)], {
        type: 'post_comment',
        title: `${auth.user.name} commented on your post`,
        body: body.body.trim().slice(0, 120),
        href: `/home/post/${postId}`,
      });
    }

    return ok({
      comment: {
        id: String(comment._id),
        parentId: comment.parentId ? String(comment.parentId) : undefined,
        body: comment.body,
        author: { id: auth.userId, name: auth.user.name, headline: auth.user.headline },
        createdAt: comment.createdAt.toISOString(),
      },
      commentCount: post.commentCount,
    }, undefined, 201);
  });
}
