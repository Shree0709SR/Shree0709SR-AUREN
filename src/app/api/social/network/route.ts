import type { NextRequest } from 'next/server';
import { Types } from 'mongoose';
import { getAuthContext } from '@/server/auth/session';
import { connectToDatabase } from '@/server/db/connection';
import { handleRoute, ok } from '@/server/http';
import ConnectionModel from '@/server/models/Connection';
import UserFollowModel from '@/server/models/UserFollow';
import UserModel from '@/server/models/User';
import UserProfileModel from '@/server/models/UserProfile';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  return handleRoute(async () => {
    const auth = await getAuthContext(request);
    await connectToDatabase();

    const q = (request.nextUrl.searchParams.get('q') ?? '').trim().toLowerCase();
    const page = Math.max(1, Number(request.nextUrl.searchParams.get('page') ?? 1) || 1);
    const limit = Math.min(12, Math.max(1, Number(request.nextUrl.searchParams.get('limit') ?? 5) || 5));

    const userFilter: Record<string, unknown> = auth ? { _id: { $ne: new Types.ObjectId(auth.userId) } } : {};

    // When searching, query matching profiles and users cleanly in MongoDB first
    let matchingUserIds: Types.ObjectId[] | null = null;
    if (q) {
      const tokens = q.split(/\s+/).filter(Boolean);
      const regexes = tokens.map((t) => new RegExp(t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i'));
      const [matchedUsers, matchedProfiles] = await Promise.all([
        UserModel.find({
          ...userFilter,
          $or: [
            { name: { $in: regexes } },
            { headline: { $in: regexes } },
            { city: { $in: regexes } },
            { email: { $in: regexes } },
          ],
        })
          .select('_id')
          .limit(60)
          .lean(),
        UserProfileModel.find({
          $or: [
            { displayName: { $in: regexes } },
            { headline: { $in: regexes } },
            { currentRole: { $in: regexes } },
            { education: { $in: regexes } },
            { city: { $in: regexes } },
            { 'skillsOffered.name': { $in: regexes } },
            { skillsWanted: { $in: regexes } },
            { learningInterests: { $in: regexes } },
          ],
        })
          .select('userId')
          .limit(60)
          .lean(),
      ]);

      const idSet = new Set<string>();
      for (const u of matchedUsers) idSet.add(String(u._id));
      for (const p of matchedProfiles) idSet.add(String(p.userId));
      matchingUserIds = [...idSet]
        .filter((id) => !auth || id !== auth.userId)
        .map((id) => new Types.ObjectId(id));
    }

    const users = await UserModel.find(
      matchingUserIds !== null ? { _id: { $in: matchingUserIds } } : userFilter
    )
      .select('name headline city avatar isVerified isDemo updatedAt')
      .sort({ profileStrength: -1, updatedAt: -1 })
      .limit(60)
      .lean();

    const userIds = users.map((u) => u._id);
    const profiles = userIds.length
      ? await UserProfileModel.find({ userId: { $in: userIds } }).lean()
      : [];
    const profileMap = new Map(profiles.map((p) => [String(p.userId), p]));

    if (!auth) {
      const guestItems = users.slice(0, limit).map((u) => {
        const p = profileMap.get(String(u._id));
        return {
          userId: String(u._id),
          name: p?.displayName || u.name,
          avatar: u.avatar,
          headline: p?.headline || u.headline || 'Growly Member',
          intro: p?.about?.slice(0, 90) || '',
          skills: (p?.skillsOffered ?? []).slice(0, 4).map((s) => s.name),
          sharedInterests: (p?.learningInterests ?? []).slice(0, 2),
          isDemo: Boolean(u.isDemo),
          isFollowing: false,
          connectionStatus: 'none',
        };
      });
      return ok({
        peopleToConnect: guestItems,
        total: users.length,
        page,
        followers: [],
        following: [],
        connections: [],
        pendingRequests: [],
      });
    }

    const userObjId = new Types.ObjectId(auth.userId);
    const [followers, following, conns, myProfile] = await Promise.all([
      UserFollowModel.find({ followingId: userObjId }).populate('followerId', 'name headline avatar').lean(),
      UserFollowModel.find({ followerId: userObjId }).populate('followingId', 'name headline avatar').lean(),
      ConnectionModel.find({ $or: [{ requesterId: userObjId }, { recipientId: userObjId }] })
        .populate('requesterId', 'name headline avatar')
        .populate('recipientId', 'name headline avatar')
        .lean(),
      UserProfileModel.findOne({ userId: userObjId }).lean(),
    ]);

    const followingSet = new Set(following.map((f) => String((f.followingId as unknown as { _id: Types.ObjectId })._id ?? f.followingId)));
    const connStatusMap = new Map<string, string>();
    const acceptedConns: Array<{ id: string; name: string; headline?: string; avatar?: string }> = [];
    const pendingIn: Array<{ userId: string; name: string; headline?: string; avatar?: string }> = [];

    for (const c of conns) {
      const reqUser = c.requesterId as unknown as { _id: Types.ObjectId; name: string; headline?: string; avatar?: string };
      const recUser = c.recipientId as unknown as { _id: Types.ObjectId; name: string; headline?: string; avatar?: string };
      const isRequester = String(reqUser._id) === auth.userId;
      const other = isRequester ? recUser : reqUser;
      const otherId = String(other._id);
      if (c.status === 'accepted') {
        connStatusMap.set(otherId, 'connected');
        acceptedConns.push({ id: otherId, name: other.name, headline: other.headline, avatar: other.avatar });
      } else if (c.status === 'pending') {
        connStatusMap.set(otherId, isRequester ? 'pending_sent' : 'pending_received');
        if (!isRequester) {
          pendingIn.push({ userId: otherId, name: other.name, headline: other.headline, avatar: other.avatar });
        }
      }
    }

    const mySkills = new Set([
      ...(myProfile?.skillsOffered ?? []).map((s) => s.name.toLowerCase()),
      ...(myProfile?.skillsWanted ?? []).map((s) => s.toLowerCase()),
      ...(myProfile?.learningInterests ?? []).map((s) => s.toLowerCase()),
    ]);
    const myInterests = new Set((myProfile?.learningInterests ?? []).map((s) => s.toLowerCase()));
    const queryTokens = q ? q.split(/\s+/).filter(Boolean) : [];

    const ranked = users
      .map((u) => {
        const uid = String(u._id);
        const p = profileMap.get(uid);
        const name = p?.displayName || u.name;
        const headline = p?.headline || u.headline || 'Growly Member';
        const theirSkills = [
          ...(p?.skillsOffered ?? []).map((s) => s.name),
          ...(p?.skillsWanted ?? []),
          ...(p?.learningInterests ?? []),
        ];
        const sharedInterests = (p?.learningInterests ?? []).filter((i) => myInterests.has(i.toLowerCase()));
        const overlap = theirSkills.filter((s) => mySkills.has(s.toLowerCase())).length;

        let searchScore = 0;
        if (queryTokens.length > 0) {
          const hay = `${name} ${headline} ${p?.currentRole ?? ''} ${p?.education ?? ''} ${p?.city || u.city || ''} ${theirSkills.join(' ')}`.toLowerCase();
          for (const tok of queryTokens) {
            if (name.toLowerCase().includes(tok)) searchScore += 5;
            if (headline.toLowerCase().includes(tok) || (p?.currentRole ?? '').toLowerCase().includes(tok)) searchScore += 3;
            if (theirSkills.some((s) => s.toLowerCase().includes(tok))) searchScore += 4;
            if (hay.includes(tok)) searchScore += 1;
          }
        }

        const connStatus = connStatusMap.get(uid) ?? 'none';
        const relBoost = connStatus === 'pending_received' ? 2 : followingSet.has(uid) ? 1 : 0;

        return {
          userId: uid,
          name,
          avatar: u.avatar,
          headline,
          intro: p?.about?.slice(0, 90) || '',
          skills: (p?.skillsOffered ?? []).slice(0, 4).map((s) => s.name),
          sharedInterests: sharedInterests.slice(0, 3),
          isDemo: Boolean(u.isDemo),
          isFollowing: followingSet.has(uid),
          connectionStatus: connStatus,
          score: searchScore * 3 + overlap + relBoost,
        };
      })
      .filter((item) => (queryTokens.length > 0 ? item.score > 0 : true))
      .sort((a, b) => {
        // Real users ALWAYS appear above demo users
        const aDemo = a.isDemo ? 1 : 0;
        const bDemo = b.isDemo ? 1 : 0;
        if (aDemo !== bDemo) return aDemo - bDemo;
        return b.score - a.score;
      });

    const start = (page - 1) * limit;
    const paged = ranked.slice(start, start + limit);

    return ok({
      peopleToConnect: paged,
      total: ranked.length,
      page,
      followers: followers.map((f) => {
        const u = f.followerId as unknown as { _id: Types.ObjectId; name: string; headline?: string; avatar?: string };
        return { id: String(u._id), name: u.name, headline: u.headline, avatar: u.avatar };
      }),
      following: following.map((f) => {
        const u = f.followingId as unknown as { _id: Types.ObjectId; name: string; headline?: string; avatar?: string };
        return { id: String(u._id), name: u.name, headline: u.headline, avatar: u.avatar };
      }),
      connections: acceptedConns,
      pendingRequests: pendingIn,
    });
  });
}
