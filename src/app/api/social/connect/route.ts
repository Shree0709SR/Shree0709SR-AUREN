import type { NextRequest } from 'next/server';
import { Types } from 'mongoose';
import { z } from 'zod';
import { requireUser } from '@/server/auth/session';
import { connectToDatabase } from '@/server/db/connection';
import { errors, handleRoute, ok } from '@/server/http';
import ConnectionModel from '@/server/models/Connection';
import UserModel from '@/server/models/User';
import { notifyUsers } from '@/server/services';
import { parseJson } from '@/server/validation';

export const dynamic = 'force-dynamic';

const connectSchema = z.object({
  targetUserId: z.string().regex(/^[a-f\d]{24}$/i, 'Invalid user ID.'),
  action: z.enum(['send', 'accept', 'reject', 'remove']).default('send'),
});

export async function POST(request: NextRequest) {
  return handleRoute(async () => {
    const auth = await requireUser(request);
    const { targetUserId, action } = await parseJson(request, connectSchema);
    await connectToDatabase();

    if (targetUserId === auth.userId) {
      throw errors.badRequest('You cannot connect with yourself.');
    }

    const target = await UserModel.findById(targetUserId).lean();
    if (!target) throw errors.notFound('User');

    const pairKey = [auth.userId, targetUserId].sort().join(':');
    const existing = await ConnectionModel.findOne({ pairKey });

    if (action === 'send') {
      if (existing) {
        if (existing.status === 'accepted') throw errors.conflict('You are already connected.');
        if (existing.status === 'pending') throw errors.conflict('A connection request is already pending.');
        existing.requesterId = new Types.ObjectId(auth.userId);
        existing.recipientId = new Types.ObjectId(targetUserId);
        existing.status = 'pending';
        await existing.save();
      } else {
        await ConnectionModel.create({
          requesterId: new Types.ObjectId(auth.userId),
          recipientId: new Types.ObjectId(targetUserId),
          pairKey,
          status: 'pending',
        });
      }

      await notifyUsers([targetUserId], {
        type: 'connection_request',
        title: `Connection request from ${auth.user.name}`,
        body: `${auth.user.name} wants to connect with you on Growly.`,
        href: '/home',
      });
      return ok({ status: 'pending_sent' }, undefined, 201);
    }

    if (!existing) throw errors.notFound('Connection');

    if (action === 'remove') {
      await ConnectionModel.deleteOne({ _id: existing._id });
      return ok({ status: 'none' });
    }

    if (String(existing.recipientId) !== auth.userId) {
      throw errors.forbidden('Only the recipient can accept or reject this connection request.');
    }

    existing.status = action === 'accept' ? 'accepted' : 'rejected';
    existing.respondedAt = new Date();
    await existing.save();

    if (action === 'accept') {
      await notifyUsers([String(existing.requesterId)], {
        type: 'connection_accepted',
        title: `${auth.user.name} accepted your connection`,
        body: 'You are now connected on Growly.',
        href: `/skills/${auth.userId}`,
      });
    }

    return ok({ status: action === 'accept' ? 'connected' : 'none' });
  });
}
