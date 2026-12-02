import type { NextRequest } from 'next/server';
import { Types } from 'mongoose';
import { requireUser } from '@/server/auth/session';
import { connectToDatabase } from '@/server/db/connection';
import { handleRoute, ok } from '@/server/http';
import { PostSaveModel } from '@/server/models/PostEngagement';
import ConnectionModel from '@/server/models/Connection';
import UserFollowModel from '@/server/models/UserFollow';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  return handleRoute(async () => {
    const auth = await requireUser(request);
    await connectToDatabase();
    const userObjId = new Types.ObjectId(auth.userId);

    const [saves, follows, conns] = await Promise.all([
      PostSaveModel.find({ userId: userObjId })
        .sort({ createdAt: -1 })
        .populate({
          path: 'postId',
          populate: { path: 'authorId', select: 'name headline avatar isVerified isDemo' },
        })
        .lean(),
      UserFollowModel.find({ followerId: userObjId }).select('followingId').lean(),
      ConnectionModel.find({
        status: 'accepted',
        $or: [{ requesterId: userObjId }, { recipientId: userObjId }],
      })
        .select('requesterId recipientId')
        .lean(),
    ]);

    const followingSet = new Set(follows.map((f) => String(f.followingId)));
    const connectedSet = new Set(
      conns.map((c) => (String(c.requesterId) === auth.userId ? String(c.recipientId) : String(c.requesterId)))
    );

    const items = saves.map((s) => {
      const p = s.postId as unknown as {
        _id?: Types.ObjectId;
        title?: string;
        content?: string;
        category?: string;
        visibility?: string;
        media?: Array<{ url: string; mimeType: string; name: string; kind: string }>;
        likeCount?: number;
        commentCount?: number;
        createdAt?: Date;
        isDemo?: boolean;
        authorId?: {
          _id: Types.ObjectId;
          name: string;
          headline?: string;
          avatar?: string;
          isVerified?: boolean;
          isDemo?: boolean;
        };
      } | null;

      if (!p || !p._id) {
        return {
          saveId: String(s._id),
          postId: null,
          unavailable: true,
          unavailableReason: 'This saved post was deleted by the author.',
          savedAt: s.createdAt.toISOString(),
        };
      }

      const authorId = p.authorId?._id ? String(p.authorId._id) : '';
      const isAuthor = authorId === auth.userId;
      const canView =
        isAuthor ||
        p.visibility === 'public' ||
        (p.visibility === 'followers' && followingSet.has(authorId)) ||
        (p.visibility === 'connections' && connectedSet.has(authorId));

      if (!canView) {
        return {
          saveId: String(s._id),
          postId: String(p._id),
          unavailable: true,
          unavailableReason: 'This post is no longer accessible under its current visibility settings.',
          savedAt: s.createdAt.toISOString(),
        };
      }

      return {
        saveId: String(s._id),
        postId: String(p._id),
        unavailable: false,
        title: p.title,
        content: p.content ?? '',
        category: p.category ?? 'general',
        visibility: p.visibility ?? 'public',
        media: (p.media ?? []).slice(0, 1),
        likeCount: p.likeCount ?? 0,
        commentCount: p.commentCount ?? 0,
        isDemo: Boolean(p.isDemo),
        author: p.authorId
          ? {
              id: authorId,
              name: p.authorId.name,
              headline: p.authorId.headline,
              avatar: p.authorId.avatar,
              isDemo: Boolean(p.authorId.isDemo),
            }
          : null,
        postUrl: `/home/post/${String(p._id)}`,
        createdAt: p.createdAt?.toISOString(),
        savedAt: s.createdAt.toISOString(),
      };
    });

    return ok({ items });
  });
}
