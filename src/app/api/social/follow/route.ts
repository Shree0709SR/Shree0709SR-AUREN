import type { NextRequest } from 'next/server';
import { Types } from 'mongoose';
import { z } from 'zod';
import { requireUser } from '@/server/auth/session';
import { connectToDatabase } from '@/server/db/connection';
import { errors, handleRoute, ok } from '@/server/http';
import UserFollowModel from '@/server/models/UserFollow';
import UserModel from '@/server/models/User';
import { notifyUsers } from '@/server/services';
import { parseJson } from '@/server/validation';

export const dynamic = 'force-dynamic';

const followSchema = z.object({
  targetUserId: z.string().regex(/^[a-f\d]{24}$/i, 'Invalid user ID.'),
});

export async function POST(request: NextRequest) {
  return handleRoute(async () => {
    const auth = await requireUser(request);
    const { targetUserId } = await parseJson(request, followSchema);
    await connectToDatabase();

    if (targetUserId === auth.userId) {
      throw errors.badRequest('You cannot follow yourself.');
    }

    const target = await UserModel.findById(targetUserId).lean();
    if (!target) throw errors.notFound('User');

    const followerId = new Types.ObjectId(auth.userId);
    const followingId = new Types.ObjectId(targetUserId);

    const existing = await UserFollowModel.findOne({ followerId, followingId });
    if (existing) {
      await UserFollowModel.deleteOne({ _id: existing._id });
      const followerCount = await UserFollowModel.countDocuments({ followingId });
      return ok({ following: false, followerCount });
    }

    await UserFollowModel.create({ followerId, followingId });
    const followerCount = await UserFollowModel.countDocuments({ followingId });

    await notifyUsers([targetUserId], {
      type: 'new_follower',
      title: `${auth.user.name} started following you`,
      body: 'View their profile to connect or follow back.',
      href: `/skills/${auth.userId}`,
    });

    return ok({ following: true, followerCount }, undefined, 201);
  });
}
