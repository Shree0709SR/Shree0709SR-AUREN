import type { NextRequest } from 'next/server';
import { Types } from 'mongoose';
import { z } from 'zod';
import { requireUser } from '@/server/auth/session';
import { connectToDatabase } from '@/server/db/connection';
import { errors, handleRoute, ok } from '@/server/http';
import SwapSessionModel from '@/server/models/SwapSession';
import { notifyUsers } from '@/server/services';
import { parseJson } from '@/server/validation';

export const dynamic = 'force-dynamic';

type Params = { params: Promise<{ sessionId: string }> };

const sessionActionSchema = z.object({
  action: z.enum(['confirm', 'reschedule', 'cancel', 'rate', 'complete']),
  startsAt: z.coerce.date().optional(),
  endsAt: z.coerce.date().optional(),
  rating: z.number().int().min(1).max(5).optional(),
  feedback: z.string().trim().max(2000).optional(),
  skillsLearned: z.string().trim().max(500).optional(),
  nextSuggestions: z.string().trim().max(1000).optional(),
});

export async function GET(request: NextRequest, { params }: Params) {
  return handleRoute(async () => {
    const { sessionId } = await params;
    const auth = await requireUser(request);
    await connectToDatabase();
    if (!Types.ObjectId.isValid(sessionId)) throw errors.notFound('Session');

    const session = await SwapSessionModel.findById(sessionId)
      .populate('participantIds', 'name headline')
      .lean();
    if (!session) throw errors.notFound('Session');

    const isParticipant = session.participantIds.some(
      (p) => String((p as unknown as { _id: Types.ObjectId })._id ?? p) === auth.userId,
    );
    if (!isParticipant) throw errors.forbidden('You do not have access to this session.');

    const now = Date.now();
    const startMs = new Date(session.startsAt).getTime();
    const endMs = new Date(session.endsAt).getTime();

    return ok({
      session: {
        id: String(session._id),
        swapId: String(session.swapId),
        startsAt: session.startsAt.toISOString(),
        endsAt: session.endsAt.toISOString(),
        status: session.status,
        livekitRoomName: session.livekitRoomName,
        canJoinNow: session.status === 'confirmed' && now >= startMs - 5 * 60 * 1000 && now <= endMs + 3600000,
        participants: (session.participantIds as unknown as Array<{ _id: Types.ObjectId; name: string; headline?: string }>).map((p) => ({
          id: String(p._id),
          name: p.name,
          headline: p.headline,
        })),
        ratings: session.ratings.map((r) => ({
          userId: String(r.userId),
          rating: r.rating,
          feedback: r.feedback,
          skillsLearned: r.skillsLearned,
          nextSuggestions: r.nextSuggestions,
        })),
      },
    });
  });
}

export async function PATCH(request: NextRequest, { params }: Params) {
  return handleRoute(async () => {
    const { sessionId } = await params;
    const auth = await requireUser(request);
    await connectToDatabase();
    if (!Types.ObjectId.isValid(sessionId)) throw errors.notFound('Session');

    const session = await SwapSessionModel.findById(sessionId);
    if (!session) throw errors.notFound('Session');

    const isParticipant = session.participantIds.some((id) => String(id) === auth.userId);
    if (!isParticipant) throw errors.forbidden('You do not have access to this session.');

    const body = await parseJson(request, sessionActionSchema);
    const otherId = session.participantIds.find((id) => String(id) !== auth.userId);

    if (body.action === 'confirm') {
      if (String(session.proposerId) === auth.userId && session.status === 'proposed') {
        throw errors.badRequest('Waiting for your partner to confirm the proposed time.');
      }
      session.status = 'confirmed';
      await session.save();
      if (otherId) {
        await notifyUsers([String(otherId)], {
          type: 'swap_session_scheduled',
          title: 'Swap session confirmed',
          body: `${auth.user.name} confirmed your session for ${session.startsAt.toLocaleString()}.`,
          href: `/skills/swaps/${String(session.swapId)}`,
        });
      }
      return ok({ status: session.status });
    }

    if (body.action === 'reschedule') {
      if (!body.startsAt || !body.endsAt || body.endsAt <= body.startsAt) {
        throw errors.badRequest('Provide valid new start and end times.');
      }
      session.startsAt = body.startsAt;
      session.endsAt = body.endsAt;
      session.proposerId = new Types.ObjectId(auth.userId);
      session.status = 'proposed';
      await session.save();
      if (otherId) {
        await notifyUsers([String(otherId)], {
          type: 'swap_session_scheduled',
          title: 'Session reschedule proposed',
          body: `${auth.user.name} proposed a new time: ${body.startsAt.toLocaleString()}.`,
          href: `/skills/swaps/${String(session.swapId)}`,
        });
      }
      return ok({ status: session.status });
    }

    if (body.action === 'cancel') {
      session.status = 'cancelled';
      await session.save();
      return ok({ status: session.status });
    }

    if (body.action === 'complete') {
      session.status = 'completed';
      await session.save();
      return ok({ status: session.status });
    }

    if (body.action === 'rate') {
      if (!body.rating) throw errors.badRequest('Provide a rating from 1 to 5.');
      session.ratings = session.ratings.filter((r) => String(r.userId) !== auth.userId);
      session.ratings.push({
        userId: new Types.ObjectId(auth.userId),
        rating: body.rating,
        feedback: body.feedback ?? '',
        skillsLearned: body.skillsLearned ?? '',
        nextSuggestions: body.nextSuggestions ?? '',
        createdAt: new Date(),
      });
      session.status = 'completed';
      await session.save();
      return ok({ status: session.status, ratingsCount: session.ratings.length });
    }

    throw errors.badRequest('Unsupported action.');
  });
}
