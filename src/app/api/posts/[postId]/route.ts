import type { NextRequest } from 'next/server';
import { Types } from 'mongoose';
import { z } from 'zod';
import { getAuthContext, requireUser } from '@/server/auth/session';
import { connectToDatabase } from '@/server/db/connection';
import { errors, handleRoute, ok } from '@/server/http';
import PostModel from '@/server/models/Post';
import { PostCommentModel, PostLikeModel, PostSaveModel } from '@/server/models/PostEngagement';
import ConnectionModel from '@/server/models/Connection';
import UserFollowModel from '@/server/models/UserFollow';
import { parseJson } from '@/server/validation';

export const dynamic = 'force-dynamic';

type Params = { params: Promise<{ postId: string }> };

export async function GET(request: NextRequest, { params }: Params) {
  return handleRoute(async () => {
    const { postId } = await params;
    const auth = await getAuthContext(request);
    await connectToDatabase();
    if (!Types.ObjectId.isValid(postId)) throw errors.notFound('Post');

    const post = await PostModel.findById(postId)
      .populate('authorId', 'name headline avatar isVerified')
      .lean();
    if (!post) throw errors.notFound('Post');

    const author = post.authorId as unknown as { _id: Types.ObjectId; name: string; headline?: string; avatar?: string; isVerified?: boolean };
    const authorId = String(author._id);

    // Server-side visibility enforcement on direct post URLs
    if (post.visibility === 'private') {
      if (!auth || auth.userId !== authorId) {
        throw errors.forbidden('This post is private to its author.');
      }
    } else if (post.visibility === 'followers') {
      if (!auth) throw errors.unauthorized();
      if (auth.userId !== authorId) {
        const isFollower = await UserFollowModel.exists({
          followerId: new Types.ObjectId(auth.userId),
          followingId: author._id,
        });
        if (!isFollower) {
          throw errors.forbidden('This post is visible to followers of the author only.');
        }
      }
    } else if (post.visibility === 'connections') {
      if (!auth) throw errors.unauthorized();
      if (auth.userId !== authorId) {
        const isConn = await ConnectionModel.exists({
          status: 'accepted',
          $or: [
            { requesterId: new Types.ObjectId(auth.userId), recipientId: author._id },
            { requesterId: author._id, recipientId: new Types.ObjectId(auth.userId) },
          ],
        });
        if (!isConn) {
          throw errors.forbidden('This post is visible to accepted connections only.');
        }
      }
    }

    const userObjId = auth ? new Types.ObjectId(auth.userId) : null;
    const [comments, liked, saved, following] = await Promise.all([
      PostCommentModel.find({ postId: post._id }).populate('authorId', 'name headline avatar').sort({ createdAt: 1 }).lean(),
      userObjId ? PostLikeModel.exists({ postId: post._id, userId: userObjId }) : false,
      userObjId ? PostSaveModel.exists({ postId: post._id, userId: userObjId }) : false,
      userObjId ? UserFollowModel.exists({ followerId: userObjId, followingId: author._id }) : false,
    ]);

    return ok({
      post: {
        id: String(post._id),
        author: { id: authorId, name: author.name, headline: author.headline, avatar: author.avatar, isVerified: author.isVerified },
        title: post.title,
        content: post.content,
        category: post.category,
        hashtags: post.hashtags,
        externalUrl: post.externalUrl,
        visibility: post.visibility,
        isDemo: Boolean(post.isDemo),
        media: post.media.map((m) => ({ url: m.url, mimeType: m.mimeType, name: m.name, kind: m.kind })),
        likeCount: post.likeCount,
        commentCount: post.commentCount,
        shareCount: post.shareCount,
        isLiked: Boolean(liked),
        isSaved: Boolean(saved),
        isFollowingAuthor: Boolean(following),
        createdAt: post.createdAt.toISOString(),
      },
      comments: comments.map((c) => {
        const ca = c.authorId as unknown as { _id: Types.ObjectId; name: string; headline?: string; avatar?: string };
        return {
          id: String(c._id),
          parentId: c.parentId ? String(c.parentId) : undefined,
          body: c.body,
          author: { id: String(ca._id), name: ca.name, headline: ca.headline, avatar: ca.avatar },
          createdAt: c.createdAt.toISOString(),
        };
      }),
    });
  });
}

const patchPostSchema = z.object({
  title: z.string().trim().max(200).optional(),
  content: z.string().trim().min(1).max(8000).optional(),
  category: z.string().trim().max(60).optional(),
  visibility: z.enum(['public', 'followers', 'connections', 'private']).optional(),
});

export async function PATCH(request: NextRequest, { params }: Params) {
  return handleRoute(async () => {
    const { postId } = await params;
    const auth = await requireUser(request);
    const body = await parseJson(request, patchPostSchema);
    await connectToDatabase();
    if (!Types.ObjectId.isValid(postId)) throw errors.notFound('Post');

    const post = await PostModel.findById(postId);
    if (!post) throw errors.notFound('Post');
    if (String(post.authorId) !== auth.userId) {
      throw errors.forbidden('Only the author can edit this post.');
    }

    if (body.title !== undefined) post.title = body.title || undefined;
    if (body.content !== undefined) post.content = body.content;
    if (body.category !== undefined) post.category = body.category;
    if (body.visibility !== undefined) post.visibility = body.visibility;
    await post.save();

    return ok({
      post: {
        id: String(post._id),
        title: post.title,
        content: post.content,
        category: post.category,
        visibility: post.visibility,
      },
    });
  });
}

export async function DELETE(request: NextRequest, { params }: Params) {
  return handleRoute(async () => {
    const { postId } = await params;
    const auth = await requireUser(request);
    await connectToDatabase();
    if (!Types.ObjectId.isValid(postId)) throw errors.notFound('Post');

    const post = await PostModel.findById(postId).lean();
    if (!post) throw errors.notFound('Post');
    if (String(post.authorId) !== auth.userId) {
      throw errors.forbidden('Only the author can delete this post.');
    }

    await Promise.all([
      PostModel.deleteOne({ _id: post._id }),
      PostCommentModel.deleteMany({ postId: post._id }),
      PostLikeModel.deleteMany({ postId: post._id }),
      PostSaveModel.deleteMany({ postId: post._id }),
    ]);

    return ok({ deleted: true });
  });
}
