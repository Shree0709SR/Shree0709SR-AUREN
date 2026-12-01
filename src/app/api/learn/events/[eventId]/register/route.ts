import type { NextRequest } from 'next/server';
import { Types } from 'mongoose';
import { z } from 'zod';
import { requireUser } from '@/server/auth/session';
import { connectToDatabase } from '@/server/db/connection';
import { errors, handleRoute, ok } from '@/server/http';
import { EventRegistrationModel } from '@/server/models/EventRegistration';
import LearningEventModel from '@/server/models/LearningEvent';
import UserFollowModel from '@/server/models/UserFollow';
import { notifyUsers } from '@/server/services';
import { parseJson } from '@/server/validation';

export const dynamic = 'force-dynamic';

type Params = { params: Promise<{ eventId: string }> };

const regBodySchema = z.object({
  answers: z.array(z.object({ question: z.string(), answer: z.string() })).default([]),
});

export async function POST(request: NextRequest, { params }: Params) {
  return handleRoute(async () => {
    const { eventId } = await params;
    const auth = await requireUser(request);
    await connectToDatabase();
    if (!Types.ObjectId.isValid(eventId)) throw errors.notFound('Event');

    const event = await LearningEventModel.findById(eventId);
    if (!event || event.status === 'draft' || event.status === 'ended') {
      throw errors.notFound('Open learning event');
    }

    const userObjId = new Types.ObjectId(auth.userId);
    const existing = await EventRegistrationModel.findOne({ eventId: event._id, userId: userObjId }).lean();
    if (existing) {
      throw errors.conflict(`You already have a registration (${existing.status}) for this event.`);
    }

    const now = Date.now();
    if (event.registrationOpensAt && now < new Date(event.registrationOpensAt).getTime()) {
      throw errors.badRequest('Registration for this event has not opened yet.');
    }
    if (event.registrationClosesAt && now > new Date(event.registrationClosesAt).getTime()) {
      throw errors.badRequest('Registration for this event has closed.');
    }

    if (event.accessType === 'followers_only') {
      const follows = await UserFollowModel.exists({
        followerId: userObjId,
        followingId: event.organizer.userId,
      });
      if (!follows && String(event.organizer.userId) !== auth.userId) {
        throw errors.forbidden('Only followers of the organizer can register for this event.');
      }
    }

    if (event.accessType === 'restricted') {
      const invited = event.invitedUserIds.some((id) => String(id) === auth.userId);
      if (!invited && String(event.organizer.userId) !== auth.userId) {
        throw errors.forbidden('This event is restricted to invited users only.');
      }
    }

    let answers: Array<{ question: string; answer: string }> = [];
    try {
      const parsed = await parseJson(request, regBodySchema);
      answers = parsed.answers;
    } catch {
      answers = [];
    }

    const approvedCount = await EventRegistrationModel.countDocuments({
      eventId: event._id,
      status: 'approved',
    });

    let status: 'pending' | 'approved' | 'waitlisted' = 'approved';
    if (event.approvalRequired || event.accessType === 'selected_attendee') {
      status = 'pending';
    } else if (approvedCount >= event.maxParticipants) {
      if (event.waitlistEnabled) {
        status = 'waitlisted';
      } else {
        throw errors.conflict('This event has reached maximum capacity.');
      }
    }

    const registration = await EventRegistrationModel.create({
      eventId: event._id,
      userId: userObjId,
      status,
      answers,
    });

    const totalCount = await EventRegistrationModel.countDocuments({
      eventId: event._id,
      status: { $in: ['approved', 'pending', 'waitlisted'] },
    });
    event.registrationCount = totalCount;
    await event.save();

    await notifyUsers([String(event.organizer.userId)], {
      type: 'event_registration',
      title: `New registration: ${event.title}`,
      body: `${auth.user.name} registered (${status}).`,
      href: `/learn/talks/${String(event._id)}`,
    });

    return ok({
      registration: {
        id: String(registration._id),
        status: registration.status,
      },
      registrationCount: totalCount,
    }, undefined, 201);
  });
}
