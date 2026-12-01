import { randomUUID } from 'node:crypto';
import type { NextRequest } from 'next/server';
import { Types } from 'mongoose';
import { z } from 'zod';
import { requireUser } from '@/server/auth/session';
import { connectToDatabase } from '@/server/db/connection';
import { errors, handleRoute, ok } from '@/server/http';
import SkillSwapModel from '@/server/models/SkillSwap';
import SwapSessionModel from '@/server/models/SwapSession';
import { notifyUsers } from '@/server/services';
import { parseJson } from '@/server/validation';

export const dynamic = 'force-dynamic';

type Params = { params: Promise<{ swapId: string }> };

export async function GET(request: NextRequest, { params }: Params) {
  return handleRoute(async () => {
    const { swapId } = await params;
    const auth = await requireUser(request);
    await connectToDatabase();
    if (!Types.ObjectId.isValid(swapId)) throw errors.notFound('Skill swap');

    const swap = await SkillSwapModel.findById(swapId)
      .populate('participantIds', 'name headline city avatar')
      .lean();
    if (!swap) throw errors.notFound('Skill swap');

    const isParticipant = swap.participantIds.some(
      (p) => String((p as unknown as { _id: Types.ObjectId })._id) === auth.userId,
    );
    if (!isParticipant) throw errors.forbidden('You do not have access to this skill swap.');

    const sessions = await SwapSessionModel.find({ swapId: swap._id }).sort({ startsAt: 1 }).lean();
    const now = Date.now();

    const participants = swap.participantIds as unknown as Array<{ _id: Types.ObjectId; name: string; headline?: string; avatar?: string }>;
    const partner = participants.find((p) => String(p._id) !== auth.userId) ?? participants[0];
    const isInitiator = String(swap.initiatorId) === auth.userId;

    return ok({
      swap: {
        id: String(swap._id),
        participants: participants.map((p) => ({ id: String(p._id), name: p.name, headline: p.headline, avatar: p.avatar })),
        partner: { id: String(partner._id), name: partner.name, headline: partner.headline, avatar: partner.avatar },
        myTeachSkill: isInitiator ? swap.initiatorTeaches : swap.partnerTeaches,
        myLearnSkill: isInitiator ? swap.partnerTeaches : swap.initiatorTeaches,
        format: swap.format,
        agreementSummary: swap.agreementSummary,
        status: swap.status,
        completionConfirmedBy: swap.completionConfirmedBy.map(String),
        createdAt: swap.createdAt.toISOString(),
      },
      sessions: sessions.map((s) => {
        const startMs = new Date(s.startsAt).getTime();
        const endMs = new Date(s.endsAt).getTime();
        return {
          id: String(s._id),
          swapId: String(s.swapId),
          proposerId: String(s.proposerId),
          startsAt: s.startsAt.toISOString(),
          endsAt: s.endsAt.toISOString(),
          recurrence: s.recurrence,
          status: s.status,
          livekitRoomName: s.livekitRoomName,
          notes: s.notes,
          canJoinNow: s.status === 'confirmed' && now >= startMs - 5 * 60 * 1000 && now <= endMs + 3600000,
          ratings: s.ratings.map((r) => ({
            userId: String(r.userId),
            rating: r.rating,
            feedback: r.feedback,
            skillsLearned: r.skillsLearned,
            nextSuggestions: r.nextSuggestions,
          })),
          createdAt: s.createdAt.toISOString(),
        };
      }),
    });
  });
}

const scheduleSchema = z.object({
  startsAt: z.coerce.date(),
  endsAt: z.coerce.date(),
  recurrence: z.enum(['one_time', 'daily', 'weekly']).default('one_time'),
  notes: z.string().trim().max(2000).optional(),
});

export async function POST(request: NextRequest, { params }: Params) {
  return handleRoute(async () => {
    const { swapId } = await params;
    const auth = await requireUser(request);
    await connectToDatabase();
    if (!Types.ObjectId.isValid(swapId)) throw errors.notFound('Skill swap');

    const swap = await SkillSwapModel.findById(swapId).lean();
    if (!swap || swap.status !== 'active') throw errors.notFound('Active skill swap');

    const isParticipant = swap.participantIds.some((id) => String(id) === auth.userId);
    if (!isParticipant) throw errors.forbidden('Not a participant in this swap.');

    const body = await parseJson(request, scheduleSchema);
    if (body.endsAt.getTime() <= body.startsAt.getTime()) {
      throw errors.badRequest('Session end time must be after start time.');
    }

    // Prevent conflicting confirmed bookings for either participant
    const conflict = await SwapSessionModel.findOne({
      participantIds: { $in: swap.participantIds },
      status: 'confirmed',
      startsAt: { $lt: body.endsAt },
      endsAt: { $gt: body.startsAt },
    }).lean();
    if (conflict) {
      throw errors.conflict('One of the participants already has a confirmed session at that time.');
    }

    const session = await SwapSessionModel.create({
      swapId: swap._id,
      participantIds: swap.participantIds,
      proposerId: new Types.ObjectId(auth.userId),
      startsAt: body.startsAt,
      endsAt: body.endsAt,
      recurrence: body.recurrence,
      status: 'proposed',
      livekitRoomName: `auren-swap-${randomUUID().slice(0, 10)}`,
      notes: body.notes,
    });

    const otherId = swap.participantIds.find((id) => String(id) !== auth.userId);
    if (otherId) {
      await notifyUsers([String(otherId)], {
        type: 'swap_session_scheduled',
        title: `Session proposed by ${auth.user.name}`,
        body: `Proposed for ${body.startsAt.toLocaleString()}`,
        href: `/skills/swaps/${swapId}`,
      });
    }

    return ok({ id: String(session._id), status: session.status }, undefined, 201);
  });
}

const swapActionSchema = z.object({
  action: z.enum(['confirm_complete', 'cancel']),
});

export async function PATCH(request: NextRequest, { params }: Params) {
  return handleRoute(async () => {
    const { swapId } = await params;
    const auth = await requireUser(request);
    await connectToDatabase();
    if (!Types.ObjectId.isValid(swapId)) throw errors.notFound('Skill swap');

    const swap = await SkillSwapModel.findById(swapId);
    if (!swap) throw errors.notFound('Skill swap');

    const isParticipant = swap.participantIds.some((id) => String(id) === auth.userId);
    if (!isParticipant) throw errors.forbidden('Not a participant in this swap.');

    const { action } = await parseJson(request, swapActionSchema);
    if (action === 'cancel') {
      swap.status = 'cancelled';
      await swap.save();
      return ok({ status: swap.status });
    }

    // Mutual completion workflow: requires at least one completed/rated session and confirmation from both participants
    const completedSessions = await SwapSessionModel.countDocuments({
      swapId: swap._id,
      status: 'completed',
    });
    if (completedSessions === 0) {
      throw errors.badRequest('Complete and rate at least one swap session before finalizing swap completion.');
    }

    if (!swap.completionConfirmedBy.some((id) => String(id) === auth.userId)) {
      swap.completionConfirmedBy.push(new Types.ObjectId(auth.userId));
    }
    if (swap.completionConfirmedBy.length >= 2) {
      swap.status = 'completed';
      swap.completedAt = new Date();
    }
    await swap.save();

    return ok({
      status: swap.status,
      completionConfirmedBy: swap.completionConfirmedBy.map(String),
    });
  });
}
