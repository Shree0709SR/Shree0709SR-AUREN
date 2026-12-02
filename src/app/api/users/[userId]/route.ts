import type { NextRequest } from 'next/server';
import { Types } from 'mongoose';
import { getAuthContext } from '@/server/auth/session';
import { connectToDatabase } from '@/server/db/connection';
import { errors, handleRoute, ok } from '@/server/http';
import ConnectionModel from '@/server/models/Connection';
import PostModel from '@/server/models/Post';
import { PostLikeModel, PostSaveModel } from '@/server/models/PostEngagement';
import UserModel from '@/server/models/User';
import UserFollowModel from '@/server/models/UserFollow';
import UserProfileModel from '@/server/models/UserProfile';

export const dynamic = 'force-dynamic';

type Params = { params: Promise<{ userId: string }> };

export async function GET(request: NextRequest, { params }: Params) {
  return handleRoute(async () => {
    const { userId } = await params;
    const auth = await getAuthContext(request);
    await connectToDatabase();

    if (!Types.ObjectId.isValid(userId)) {
      throw errors.notFound('User profile');
    }

    const targetObjId = new Types.ObjectId(userId);
    const targetUser = await UserModel.findById(targetObjId)
      .select('name email phone phoneCountryCode emailVerified phoneVerified role headline city avatar isVerified isDemo swapCredits profileStrength createdAt')
      .lean();

    if (!targetUser) {
      throw errors.notFound('User profile');
    }

    const isSelf = Boolean(auth && auth.userId === userId);
    const viewerObjId = auth ? new Types.ObjectId(auth.userId) : null;

    const [profile, followerCount, followingCount, connectionCount, followDoc, connDoc] = await Promise.all([
      UserProfileModel.findOne({ userId: targetObjId }).lean(),
      UserFollowModel.countDocuments({ followingId: targetObjId }),
      UserFollowModel.countDocuments({ followerId: targetObjId }),
      ConnectionModel.countDocuments({
        status: 'accepted',
        $or: [{ requesterId: targetObjId }, { recipientId: targetObjId }],
      }),
      viewerObjId && !isSelf
        ? UserFollowModel.exists({ followerId: viewerObjId, followingId: targetObjId })
        : false,
      viewerObjId && !isSelf
        ? ConnectionModel.findOne({
            $or: [
              { requesterId: viewerObjId, recipientId: targetObjId },
              { requesterId: targetObjId, recipientId: viewerObjId },
            ],
          }).lean()
        : null,
    ]);

    const isFollowing = Boolean(followDoc);
    let connectionStatus: 'none' | 'pending_sent' | 'pending_received' | 'connected' = 'none';
    if (connDoc) {
      if (connDoc.status === 'accepted') connectionStatus = 'connected';
      else if (connDoc.status === 'pending') {
        connectionStatus = String(connDoc.requesterId) === auth?.userId ? 'pending_sent' : 'pending_received';
      }
    }

    const allowedVisibilities: Array<'public' | 'followers' | 'connections' | 'private'> = ['public'];
    if (isSelf) {
      allowedVisibilities.push('followers', 'connections', 'private');
    } else {
      if (isFollowing) allowedVisibilities.push('followers');
      if (connectionStatus === 'connected') allowedVisibilities.push('connections');
    }

    const posts = await PostModel.find({
      authorId: targetObjId,
      visibility: { $in: allowedVisibilities },
    })
      .sort({ createdAt: -1 })
      .limit(100)
      .lean();

    const postIds = posts.map((p) => p._id);
    const [likes, saves] = viewerObjId && postIds.length
      ? await Promise.all([
          PostLikeModel.find({ userId: viewerObjId, postId: { $in: postIds } }).select('postId').lean(),
          PostSaveModel.find({ userId: viewerObjId, postId: { $in: postIds } }).select('postId').lean(),
        ])
      : [[], []];
    const likedSet = new Set(likes.map((l) => String(l.postId)));
    const savedSet = new Set(saves.map((s) => String(s.postId)));

    return ok({
      isSelf,
      user: {
        id: String(targetUser._id),
        name: profile?.displayName || targetUser.name,
        headline: profile?.headline || targetUser.headline || 'Growly Member',
        city: profile?.city || targetUser.city || '',
        avatar: targetUser.avatar,
        isVerified: Boolean(targetUser.isVerified),
        emailVerified: Boolean(targetUser.emailVerified),
        phoneVerified: Boolean(targetUser.phoneVerified),
        isDemo: Boolean(targetUser.isDemo),
        role: targetUser.role,
        swapCredits: isSelf ? targetUser.swapCredits : undefined,
        profileStrength: targetUser.profileStrength,
        email: isSelf ? targetUser.email : undefined,
        phone: isSelf ? targetUser.phone : undefined,
        joinedAt: targetUser.createdAt.toISOString(),
      },
      profile: profile
        ? {
            about: profile.about,
            currentRole: profile.currentRole,
            education: profile.education,
            skillsOffered: profile.skillsOffered ?? [],
            skillsWanted: profile.skillsWanted ?? [],
            learningInterests: profile.learningInterests ?? [],
            availability: profile.availability ?? [],
            preferredMethod: profile.preferredMethod,
            languages: profile.languages ?? [],
            portfolioLinks: profile.portfolioLinks ?? [],
            sessionPreferences: profile.sessionPreferences,
            exchangeEnabled: Boolean(profile.exchangeEnabled ?? profile.isExchangeReady),
            isExchangeReady: Boolean(profile.isExchangeReady),
            completionScore: profile.completionScore,
          }
        : null,
      social: {
        followerCount,
        followingCount,
        connectionCount,
        isFollowing,
        connectionStatus,
      },
      activityPosts: posts.map((p) => ({
        id: String(p._id),
        title: p.title,
        content: p.content,
        category: p.category,
        hashtags: p.hashtags,
        externalUrl: p.externalUrl,
        visibility: p.visibility,
        status: 'published',
        isDemo: Boolean(p.isDemo),
        media: p.media.map((m) => ({ url: m.url, mimeType: m.mimeType, name: m.name, kind: m.kind })),
        likeCount: p.likeCount,
        commentCount: p.commentCount,
        shareCount: p.shareCount,
        isLiked: likedSet.has(String(p._id)),
        isSaved: savedSet.has(String(p._id)),
        createdAt: p.createdAt.toISOString(),
      })),
    });
  });
}
