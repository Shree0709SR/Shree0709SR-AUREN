import type { NextRequest } from 'next/server';
import { Types } from 'mongoose';
import { getAuthContext } from '@/server/auth/session';
import { connectToDatabase } from '@/server/db/connection';
import { handleRoute, ok } from '@/server/http';
import ConnectionModel from '@/server/models/Connection';
import SkillExchangeRequestModel from '@/server/models/SkillExchangeRequest';
import SkillSwapModel from '@/server/models/SkillSwap';
import SwapSessionModel from '@/server/models/SwapSession';
import UserFollowModel from '@/server/models/UserFollow';
import UserModel from '@/server/models/User';
import UserProfileModel from '@/server/models/UserProfile';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  return handleRoute(async () => {
    const auth = await getAuthContext(request);
    await connectToDatabase();

    const q = (request.nextUrl.searchParams.get('q') ?? '').trim().toLowerCase();
    const skillFilter = (request.nextUrl.searchParams.get('skill') ?? '').trim().toLowerCase();

    const [users, profiles] = await Promise.all([
      UserModel.find({}).select('name headline city avatar isVerified isDemo updatedAt').sort({ updatedAt: -1 }).limit(80).lean(),
      UserProfileModel.find({}).lean(),
    ]);

    const profileByUser = new Map(profiles.map((p) => [String(p.userId), p]));
    const myProfile = auth ? profileByUser.get(auth.userId) : null;
    const userObjId = auth ? new Types.ObjectId(auth.userId) : null;

    const [follows, connections, incomingReqs, sentReqs, mySwaps] = userObjId
      ? await Promise.all([
          UserFollowModel.find({ followerId: userObjId }).select('followingId').lean(),
          ConnectionModel.find({ $or: [{ requesterId: userObjId }, { recipientId: userObjId }] }).lean(),
          SkillExchangeRequestModel.find({ receiverId: userObjId })
            .populate('senderId', 'name headline avatar')
            .sort({ createdAt: -1 })
            .lean(),
          SkillExchangeRequestModel.find({ senderId: userObjId })
            .populate('receiverId', 'name headline avatar')
            .sort({ createdAt: -1 })
            .lean(),
          SkillSwapModel.find({ participantIds: userObjId })
            .populate('participantIds', 'name headline avatar')
            .sort({ updatedAt: -1 })
            .lean(),
        ])
      : [[], [], [], [], []];

    const followingSet = new Set(follows.map((f) => String(f.followingId)));
    const connMap = new Map<string, string>();
    for (const c of connections) {
      const other = String(c.requesterId) === auth?.userId ? String(c.recipientId) : String(c.requesterId);
      if (c.status === 'accepted') connMap.set(other, 'connected');
      else if (c.status === 'pending') {
        connMap.set(other, String(c.requesterId) === auth?.userId ? 'pending_sent' : 'pending_received');
      }
    }

    const people = users
      .filter((u) => !auth || String(u._id) !== auth.userId)
      .filter((u) => {
        const p = profileByUser.get(String(u._id));
        return Boolean(p && p.isExchangeReady && p.exchangeEnabled !== false);
      })
      .map((u) => {
        const uid = String(u._id);
        const p = profileByUser.get(uid)!;
        return {
          userId: uid,
          name: p.displayName || u.name,
          avatar: u.avatar,
          headline: p.headline || u.headline || 'Growly Member',
          about: p.about ?? '',
          currentRole: p.currentRole ?? '',
          city: p.city || u.city || '',
          skillsOffered: p.skillsOffered ?? [],
          skillsWanted: p.skillsWanted ?? [],
          learningInterests: p.learningInterests ?? [],
          availability: p.availability ?? [],
          preferredMethod: p.preferredMethod ?? 'video',
          languages: p.languages ?? ['English'],
          completionScore: p.completionScore ?? 20,
          exchangeEnabled: Boolean(p.exchangeEnabled ?? p.isExchangeReady),
          isExchangeReady: Boolean(p.isExchangeReady),
          isVerified: u.isVerified,
          isDemo: Boolean(u.isDemo),
          isFollowing: followingSet.has(uid),
          connectionStatus: connMap.get(uid) ?? 'none',
        };
      })
      .filter((person) => {
        if (q) {
          const hay = `${person.name} ${person.headline} ${person.city} ${person.skillsOffered.map((s) => s.name).join(' ')} ${person.skillsWanted.join(' ')}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        if (skillFilter) {
          const hasSkill =
            person.skillsOffered.some((s) => s.name.toLowerCase().includes(skillFilter)) ||
            person.skillsWanted.some((s) => s.toLowerCase().includes(skillFilter));
          if (!hasSkill) return false;
        }
        return true;
      });

    // AI-style skill & goal compatibility recommendations using real profile records
    const myOffered = new Set((myProfile?.skillsOffered ?? []).map((s) => s.name.toLowerCase()));
    const myWanted = new Set((myProfile?.skillsWanted ?? []).map((s) => s.toLowerCase()));
    const myDays = new Set((myProfile?.availability ?? []).map((a) => a.day));

    const recommendations = people
      .map((p) => {
        const reasons: string[] = [];
        let score = 0;
        const theyOfferMatch = p.skillsOffered.find((s) => myWanted.has(s.name.toLowerCase()));
        const theyWantMatch = p.skillsWanted.find((s) => myOffered.has(s.toLowerCase()));
        if (theyOfferMatch) {
          score += 4;
          reasons.push(`Offers ${theyOfferMatch.name} (${theyOfferMatch.proficiency}) which you want to learn`);
        }
        if (theyWantMatch) {
          score += 4;
          reasons.push(`Wants to learn ${theyWantMatch} which you teach`);
        }
        const sharedDay = p.availability.find((a) => myDays.has(a.day));
        if (sharedDay) {
          score += 2;
          reasons.push(`Mutually available on ${sharedDay.day}`);
        }
        if (reasons.length === 0) {
          reasons.push(p.isExchangeReady ? 'Active exchange-ready profile in your network' : 'Active Growly professional');
        }
        return { person: p, score, reason: reasons.join(' · ') };
      })
      .sort((a, b) => b.score - a.score)
      .slice(0, 5);

    const activeSwaps = mySwaps.filter((s) => s.status === 'active');
    const completedSwaps = mySwaps.filter((s) => s.status === 'completed');

    const swapIds = mySwaps.map((s) => s._id);
    const sessions = swapIds.length
      ? await SwapSessionModel.find({ swapId: { $in: swapIds } }).sort({ startsAt: 1 }).lean()
      : [];

    const mapSwap = (s: (typeof mySwaps)[number]) => {
      const participants = (s.participantIds as unknown as Array<{ _id: Types.ObjectId; name: string; headline?: string }>) ?? [];
      const partner = participants.find((p) => String(p._id) !== auth?.userId) ?? participants[0];
      const isInitiator = String(s.initiatorId) === auth?.userId;
      const nextSession = sessions.find((sess) => String(sess.swapId) === String(s._id) && sess.status !== 'cancelled' && sess.status !== 'completed');
      return {
        id: String(s._id),
        partner: partner ? { id: String(partner._id), name: partner.name, headline: partner.headline } : { id: '', name: 'Partner' },
        myTeachSkill: isInitiator ? s.initiatorTeaches : s.partnerTeaches,
        myLearnSkill: isInitiator ? s.partnerTeaches : s.initiatorTeaches,
        format: s.format,
        status: s.status,
        nextSession: nextSession ? { id: String(nextSession._id), startsAt: nextSession.startsAt.toISOString(), status: nextSession.status } : null,
        createdAt: s.createdAt.toISOString(),
      };
    };

    return ok({
      mySummary: auth
        ? {
            completionScore: myProfile?.completionScore ?? 10,
            isExchangeReady: Boolean(myProfile?.isExchangeReady),
            activeSwapCount: activeSwaps.length,
            maxActiveSwaps: 5,
            incomingRequests: incomingReqs.map((r) => {
              const s = r.senderId as unknown as { _id: Types.ObjectId; name: string; headline?: string } | null;
              return {
                id: String(r._id),
                sender: { id: String(s?._id ?? r.senderId), name: s?.name ?? 'User', headline: s?.headline },
                teachSkill: r.teachSkill,
                learnSkill: r.learnSkill,
                format: r.format,
                proposedAvailability: r.proposedAvailability,
                message: r.message,
                status: r.status,
                swapId: r.swapId ? String(r.swapId) : undefined,
                createdAt: r.createdAt.toISOString(),
              };
            }),
            sentRequests: sentReqs.map((r) => {
              const rec = r.receiverId as unknown as { _id: Types.ObjectId; name: string; headline?: string } | null;
              return {
                id: String(r._id),
                receiver: { id: String(rec?._id ?? r.receiverId), name: rec?.name ?? 'User', headline: rec?.headline },
                teachSkill: r.teachSkill,
                learnSkill: r.learnSkill,
                format: r.format,
                proposedAvailability: r.proposedAvailability,
                message: r.message,
                status: r.status,
                swapId: r.swapId ? String(r.swapId) : undefined,
                createdAt: r.createdAt.toISOString(),
              };
            }),
            activeSwaps: activeSwaps.map(mapSwap),
            completedSwaps: completedSwaps.map(mapSwap),
          }
        : null,
      people,
      recommendations,
    });
  });
}
