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

    const [users, profiles] = await Promise.all([
      UserModel.find({}).select('name headline city avatar isVerified').sort({ updatedAt: -1 }).limit(30).lean(),
      UserProfileModel.find({}).lean(),
    ]);
    const profileMap = new Map(profiles.map((p) => [String(p.userId), p]));

    if (!auth) {
      return ok({
        peopleToConnect: users.slice(0, 6).map((u) => {
          const p = profileMap.get(String(u._id));
          return {
            userId: String(u._id),
            name: p?.displayName || u.name,
            headline: p?.headline || u.headline || 'AUREN Member',
            intro: p?.about?.slice(0, 90) || '',
            skills: (p?.skillsOffered ?? []).slice(0, 3).map((s) => s.name),
            isFollowing: false,
            connectionStatus: 'none',
          };
        }),
        followers: [],
        following: [],
        connections: [],
        pendingRequests: [],
      });
    }

    const userObjId = new Types.ObjectId(auth.userId);
    const [followers, following, conns] = await Promise.all([
      UserFollowModel.find({ followingId: userObjId }).populate('followerId', 'name headline').lean(),
      UserFollowModel.find({ followerId: userObjId }).populate('followingId', 'name headline').lean(),
      ConnectionModel.find({ $or: [{ requesterId: userObjId }, { recipientId: userObjId }] })
        .populate('requesterId', 'name headline')
        .populate('recipientId', 'name headline')
        .lean(),
    ]);

    const followingSet = new Set(following.map((f) => String((f.followingId as unknown as { _id: Types.ObjectId })._id ?? f.followingId)));
    const connStatusMap = new Map<string, string>();
    const acceptedConns: Array<{ id: string; name: string; headline?: string }> = [];
    const pendingIn: Array<{ userId: string; name: string; headline?: string }> = [];

    for (const c of conns) {
      const reqUser = c.requesterId as unknown as { _id: Types.ObjectId; name: string; headline?: string };
      const recUser = c.recipientId as unknown as { _id: Types.ObjectId; name: string; headline?: string };
      const isRequester = String(reqUser._id) === auth.userId;
      const other = isRequester ? recUser : reqUser;
      const otherId = String(other._id);
      if (c.status === 'accepted') {
        connStatusMap.set(otherId, 'connected');
        acceptedConns.push({ id: otherId, name: other.name, headline: other.headline });
      } else if (c.status === 'pending') {
        connStatusMap.set(otherId, isRequester ? 'pending_sent' : 'pending_received');
        if (!isRequester) {
          pendingIn.push({ userId: otherId, name: other.name, headline: other.headline });
        }
      }
    }

    const myProfile = profileMap.get(auth.userId);
    const mySkills = new Set([
      ...(myProfile?.skillsOffered ?? []).map((s) => s.name.toLowerCase()),
      ...(myProfile?.skillsWanted ?? []).map((s) => s.toLowerCase()),
      ...(myProfile?.learningInterests ?? []).map((s) => s.toLowerCase()),
    ]);

    const peopleToConnect = users
      .filter((u) => String(u._id) !== auth.userId)
      .map((u) => {
        const uid = String(u._id);
        const p = profileMap.get(uid);
        const theirSkills = [
          ...(p?.skillsOffered ?? []).map((s) => s.name),
          ...(p?.learningInterests ?? []),
        ];
        const overlap = theirSkills.filter((s) => mySkills.has(s.toLowerCase())).length;
        return {
          userId: uid,
          name: p?.displayName || u.name,
          headline: p?.headline || u.headline || 'AUREN Member',
          intro: p?.about?.slice(0, 90) || '',
          skills: (p?.skillsOffered ?? []).slice(0, 3).map((s) => s.name),
          isFollowing: followingSet.has(uid),
          connectionStatus: connStatusMap.get(uid) ?? 'none',
          score: overlap,
        };
      })
      .sort((a, b) => b.score - a.score)
      .slice(0, 6);

    return ok({
      peopleToConnect,
      followers: followers.map((f) => {
        const u = f.followerId as unknown as { _id: Types.ObjectId; name: string; headline?: string };
        return { id: String(u._id), name: u.name, headline: u.headline };
      }),
      following: following.map((f) => {
        const u = f.followingId as unknown as { _id: Types.ObjectId; name: string; headline?: string };
        return { id: String(u._id), name: u.name, headline: u.headline };
      }),
      connections: acceptedConns,
      pendingRequests: pendingIn,
    });
  });
}
