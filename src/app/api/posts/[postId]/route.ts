import type { NextRequest } from 'next/server';
import { Types } from 'mongoose';
import { getAuthContext, requireUser } from '@/server/auth/session';
import { connectToDatabase } from '@/server/db/connection';
import { errors, handleRoute, ok } from '@/server/http';
import PostModel from '@/server/models/Post';
import { PostCommentModel, PostLikeModel, PostSaveModel } from '@/server/models/PostEngagement';
import UserFollowModel from '@/server/models/UserFollow';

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
    if (post.visibility === 'followers') {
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
    }

    const userObjId = auth ? new Types.ObjectId(auth.userId) : null;
    const [comments, liked, saved, following] = await Promise.all([
      PostCommentModel.find({ postId: post._id }).populate('authorId', 'name headline').sort({ createdAt: 1 }).lean(),
      userObjId ? PostLikeModel.exists({ postId: post._id, userId: userObjId }) : false,
      userObjId ? PostSaveModel.exists({ postId: post._id, userId: userObjId }) : false,
      userObjId ? UserFollowModel.exists({ followerId: userObjId, followingId: author._id }) : false,
    ]);

    return ok({
      post: {
        id: String(post._id),
        author: { id: authorId, name: author.name, headline: author.headline, avatar: author.avatar, isVerified: author.isVerified },
        content: post.content,
        category: post.category,
        hashtags: post.hashtags,
        externalUrl: post.externalUrl,
        visibility: post.visibility,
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
        const ca = c.authorId as unknown as { _id: Types.ObjectId; name: string; headline?: string };
        return {
          id: String(c._id),
          parentId: c.parentId ? String(c.parentId) : undefined,
          body: c.body,
          author: { id: String(ca._id), name: ca.name, headline: ca.headline },
          createdAt: c.createdAt.toISOString(),
        };
      }),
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
