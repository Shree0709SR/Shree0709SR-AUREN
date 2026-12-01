import type { NextRequest } from 'next/server';
import { Types } from 'mongoose';
import { z } from 'zod';
import { requireUser } from '@/server/auth/session';
import { connectToDatabase } from '@/server/db/connection';
import { errors, handleRoute, ok } from '@/server/http';
import { EventRegistrationModel } from '@/server/models/EventRegistration';
import LearningEventModel from '@/server/models/LearningEvent';
import { notifyUsers } from '@/server/services';
import { parseJson } from '@/server/validation';

export const dynamic = 'force-dynamic';

type Params = { params: Promise<{ eventId: string; regId: string }> };

const reviewSchema = z.object({
  status: z.enum(['approved', 'rejected', 'waitlisted']),
});

export async function PATCH(request: NextRequest, { params }: Params) {
  return handleRoute(async () => {
    const { eventId, regId } = await params;
    const auth = await requireUser(request);
    await connectToDatabase();
    if (!Types.ObjectId.isValid(eventId) || !Types.ObjectId.isValid(regId)) {
      throw errors.notFound('Registration');
    }

    const event = await LearningEventModel.findById(eventId).lean();
    if (!event) throw errors.notFound('Event');
    if (String(event.organizer.userId) !== auth.userId) {
      throw errors.forbidden('Only the event organizer can manage registrations.');
    }

    const { status } = await parseJson(request, reviewSchema);
    const reg = await EventRegistrationModel.findOne({
      _id: new Types.ObjectId(regId),
      eventId: event._id,
    });
    if (!reg) throw errors.notFound('Registration');

    if (status === 'approved' && reg.status !== 'approved') {
      const approvedCount = await EventRegistrationModel.countDocuments({
        eventId: event._id,
        status: 'approved',
      });
      if (approvedCount >= event.maxParticipants) {
        throw errors.conflict('Cannot approve: event capacity has been reached.');
      }
    }

    reg.status = status;
    reg.reviewedBy = new Types.ObjectId(auth.userId);
    reg.reviewedAt = new Date();
    await reg.save();

    const notifType =
      status === 'approved'
        ? 'event_registration_approved'
        : status === 'rejected'
          ? 'event_registration_rejected'
          : 'event_registration_waitlisted';

    await notifyUsers([String(reg.userId)], {
      type: notifType,
      title: `Registration ${status}: ${event.title}`,
      body: `Your registration for "${event.title}" is now ${status}.`,
      href: `/learn/talks/${eventId}`,
    });

    return ok({ id: String(reg._id), status: reg.status });
  });
}
