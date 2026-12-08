import type { NextRequest } from 'next/server';
import { Types } from 'mongoose';
import { getAuthContext, requireUser } from '@/server/auth/session';
import { connectToDatabase } from '@/server/db/connection';
import { errors, handleRoute, ok } from '@/server/http';
import PostModel, { type IPostMediaItem } from '@/server/models/Post';
import { PostCommentModel, PostLikeModel, PostSaveModel } from '@/server/models/PostEngagement';
import ConnectionModel from '@/server/models/Connection';
import NotificationModel from '@/server/models/Notification';
import UserFollowModel from '@/server/models/UserFollow';
import { storage } from '@/server/storage';

export const dynamic = 'force-dynamic';

const ALLOWED_IMAGE_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/gif']);
const ALLOWED_VIDEO_TYPES = new Set(['video/mp4', 'video/webm', 'video/quicktime']);

export async function GET(request: NextRequest) {
  return handleRoute(async () => {
    const auth = await getAuthContext(request);
    await connectToDatabase();

    const feedFilter = (request.nextUrl.searchParams.get('filter') ?? 'latest').toLowerCase();
    const userObjId = auth ? new Types.ObjectId(auth.userId) : null;
    const [follows, connections] = userObjId
      ? await Promise.all([
          UserFollowModel.find({ followerId: userObjId }).select('followingId').lean(),
          ConnectionModel.find({
            status: 'accepted',
            $or: [{ requesterId: userObjId }, { recipientId: userObjId }],
          })
            .select('requesterId recipientId')
            .lean(),
        ])
      : [[], []];
    const followingIds = follows.map((f) => f.followingId);
    const followingSet = new Set(followingIds.map(String));
    const connectedIds = connections.map((c) =>
      String(c.requesterId) === auth!.userId ? c.recipientId : c.requesterId
    );
    const connectedSet = new Set(connectedIds.map(String));

    const visibilityClause = userObjId
      ? {
          $or: [
            { visibility: 'public' as const },
            { visibility: 'followers' as const, authorId: { $in: [userObjId, ...followingIds] } },
            { visibility: 'connections' as const, authorId: { $in: [userObjId, ...connectedIds] } },
            { visibility: 'private' as const, authorId: userObjId },
          ],
        }
      : { visibility: 'public' as const };

    const extraConditions: Record<string, unknown>[] = [visibilityClause];
    if (feedFilter === 'following' && userObjId) {
      extraConditions.push({ authorId: { $in: followingIds } });
    } else if (feedFilter === 'connections' && userObjId) {
      extraConditions.push({ authorId: { $in: connectedIds } });
    } else if (feedFilter === 'learning') {
      extraConditions.push({ category: { $in: ['learning', 'skill_exchange'] } });
    } else if (feedFilter === 'webinars') {
      extraConditions.push({ category: 'webinar' });
    } else if (feedFilter === 'courses') {
      extraConditions.push({ category: 'course' });
    } else if (feedFilter === 'updates') {
      extraConditions.push({ category: { $in: ['announcement', 'workspace', 'update', 'career'] } });
    }

    const filter = extraConditions.length === 1 ? visibilityClause : { $and: extraConditions };
    const sortSpec: Record<string, 1 | -1> =
      feedFilter === 'popular'
        ? { likeCount: -1, commentCount: -1, createdAt: -1 }
        : { createdAt: -1 };

    const posts = await PostModel.find(filter)
      .populate('authorId', 'name headline avatar isVerified isDemo')
      .sort(sortSpec)
      .limit(50)
      .lean();

    // Prioritize real users' posts over demo posts, and own/connected/followed posts in 'latest'
    const orderedPosts =
      userObjId && feedFilter === 'latest'
        ? [...posts].sort((a, b) => {
            const aDemo = a.isDemo ? 1 : 0;
            const bDemo = b.isDemo ? 1 : 0;
            if (aDemo !== bDemo) return aDemo - bDemo;
            const rank = (p: (typeof posts)[number]) => {
              const aid = String((p.authorId as unknown as { _id: Types.ObjectId })._id);
              if (aid === auth!.userId) return 3;
              if (connectedSet.has(aid) || followingSet.has(aid)) return 2;
              return 1;
            };
            const diff = rank(b) - rank(a);
            if (diff !== 0) return diff;
            return b.createdAt.getTime() - a.createdAt.getTime();
          })
        : posts;

    const postIds = orderedPosts.map((p) => p._id);
    const [likes, saves] = userObjId && postIds.length
      ? await Promise.all([
          PostLikeModel.find({ userId: userObjId, postId: { $in: postIds } }).select('postId').lean(),
          PostSaveModel.find({ userId: userObjId, postId: { $in: postIds } }).select('postId').lean(),
        ])
      : [[], []];
    const likedSet = new Set(likes.map((l) => String(l.postId)));
    const savedSet = new Set(saves.map((s) => String(s.postId)));

    return ok({
      items: orderedPosts.map((p) => {
        const a = p.authorId as unknown as {
          _id: Types.ObjectId;
          name: string;
          headline?: string;
          avatar?: string;
          isVerified?: boolean;
          isDemo?: boolean;
        };
        const pid = String(p._id);
        return {
          id: pid,
          author: {
            id: String(a._id),
            name: a.name,
            headline: a.headline,
            avatar: a.avatar,
            isVerified: a.isVerified,
            isDemo: Boolean(a.isDemo),
          },
          title: p.title,
          content: p.content,
          category: p.category,
          hashtags: p.hashtags,
          externalUrl: p.externalUrl,
          visibility: p.visibility,
          isDemo: Boolean(p.isDemo),
          media: p.media.map((m) => ({ url: m.url, mimeType: m.mimeType, name: m.name, kind: m.kind })),
          likeCount: p.likeCount,
          commentCount: p.commentCount,
          shareCount: p.shareCount,
          isLiked: likedSet.has(pid),
          isSaved: savedSet.has(pid),
          isFollowingAuthor: followingSet.has(String(a._id)),
          isConnectedAuthor: connectedSet.has(String(a._id)),
          createdAt: p.createdAt.toISOString(),
        };
      }),
    });
  });
}

export async function POST(request: NextRequest) {
  return handleRoute(async () => {
    const auth = await requireUser(request);
    await connectToDatabase();

    const contentType = request.headers.get('content-type') || '';
    let title: string | undefined;
    let content = '';
    let category = 'general';
    let externalUrl: string | undefined;
    let visibility: 'public' | 'followers' | 'connections' | 'private' = 'public';
    let hashtags: string[] = [];
    const media: IPostMediaItem[] = [];

    if (contentType.includes('multipart/form-data')) {
      const formData = await request.formData();
      const rawTitle = String(formData.get('title') ?? '').trim();
      title = rawTitle || undefined;
      content = String(formData.get('content') ?? '').trim();
      category = String(formData.get('category') ?? 'general').trim() || 'general';
      const rawUrl = String(formData.get('externalUrl') ?? '').trim();
      externalUrl = rawUrl || undefined;
      const rawVis = String(formData.get('visibility') ?? 'public');
      visibility =
        rawVis === 'followers'
          ? 'followers'
          : rawVis === 'connections'
            ? 'connections'
            : rawVis === 'private'
              ? 'private'
              : 'public';
      const rawTags = String(formData.get('hashtags') ?? '');
      hashtags = rawTags
        .split(/[\s,]+/)
        .map((t) => t.replace(/^#/, '').trim().toLowerCase())
        .filter(Boolean)
        .slice(0, 15);

      const files = formData.getAll('media');
      for (const entry of files) {
        if (!(entry instanceof File) || entry.size === 0) continue;
        const isImg = ALLOWED_IMAGE_TYPES.has(entry.type);
        const isVid = ALLOWED_VIDEO_TYPES.has(entry.type);
        if (!isImg && !isVid) {
          throw errors.badRequest(`Unsupported media type: ${entry.type}. Allowed: JPEG, PNG, WebP, GIF, MP4, WebM.`);
        }
        const stored = await storage.save(entry);
        media.push({
          url: `/api/posts/media/${stored.storageKey}`,
          storageKey: stored.storageKey,
          mimeType: stored.mimeType,
          name: stored.originalName,
          size: stored.size,
          kind: isVid ? 'video' : 'image',
        });
      }
    } else {
      const json = (await request.json()) as {
        title?: string;
        content?: string;
        category?: string;
        externalUrl?: string;
        visibility?: string;
        hashtags?: string[];
      };
      title = json.title?.trim() || undefined;
      content = String(json.content ?? '').trim();
      category = String(json.category ?? 'general').trim() || 'general';
      externalUrl = json.externalUrl?.trim() || undefined;
      visibility =
        json.visibility === 'followers'
          ? 'followers'
          : json.visibility === 'connections'
            ? 'connections'
            : json.visibility === 'private'
              ? 'private'
              : 'public';
      hashtags = (json.hashtags ?? []).map((t) => t.replace(/^#/, '').trim().toLowerCase()).filter(Boolean);
    }

    if (!content) {
      throw errors.badRequest('Post content is required.');
    }

    // Also extract #hashtags from post text
    const inlineTags = (content.match(/#([A-Za-z0-9_]+)/g) ?? []).map((t) => t.slice(1).toLowerCase());
    hashtags = [...new Set([...hashtags, ...inlineTags])].slice(0, 20);

    const post = await PostModel.create({
      authorId: new Types.ObjectId(auth.userId),
      ...(title ? { title } : {}),
      content,
      category,
      hashtags,
      externalUrl,
      visibility,
      isDemo: Boolean(auth.user.isDemo),
      media,
    });

    // Notify accepted connections & followers when a non-private post is published
    if (visibility !== 'private') {
      const authorObjId = new Types.ObjectId(auth.userId);
      const [conns, followers] = await Promise.all([
        ConnectionModel.find({
          status: 'accepted',
          $or: [{ requesterId: authorObjId }, { recipientId: authorObjId }],
        }).select('requesterId recipientId').lean(),
        visibility === 'connections'
          ? []
          : UserFollowModel.find({ followingId: authorObjId }).select('followerId').lean(),
      ]);
      const connIds = new Set(
        conns.map((c) => (String(c.requesterId) === auth.userId ? String(c.recipientId) : String(c.requesterId)))
      );
      const notifTargets = new Map<string, string>();
      for (const cid of connIds) notifTargets.set(cid, 'Connected');
      for (const f of followers) {
        const fid = String(f.followerId);
        if (!notifTargets.has(fid)) notifTargets.set(fid, 'Following');
      }
      if (notifTargets.size > 0) {
        const preview = (title ? `${title} — ` : '') + content.slice(0, 90);
        await NotificationModel.insertMany(
          [...notifTargets.entries()].slice(0, 50).map(([uid, rel]) => ({
            userId: new Types.ObjectId(uid),
            type: 'announcement',
            title: `${auth.user.name} (${rel}) shared a new post`,
            body: preview,
            href: `/home/post/${String(post._id)}`,
            isDemo: Boolean(auth.user.isDemo),
          }))
        ).catch(() => {});
      }
    }

    return ok({
      post: {
        id: String(post._id),
        author: {
          id: auth.userId,
          name: auth.user.name,
          headline: auth.user.headline,
          avatar: auth.user.avatar,
          isVerified: auth.user.isVerified,
        },
        title: post.title,
        content: post.content,
        category: post.category,
        hashtags: post.hashtags,
        externalUrl: post.externalUrl,
        visibility: post.visibility,
        media: post.media.map((m) => ({ url: m.url, mimeType: m.mimeType, name: m.name, kind: m.kind })),
        likeCount: 0,
        commentCount: 0,
        shareCount: 0,
        isLiked: false,
        isSaved: false,
        isFollowingAuthor: false,
        createdAt: post.createdAt.toISOString(),
      },
    }, undefined, 201);
  });
}
