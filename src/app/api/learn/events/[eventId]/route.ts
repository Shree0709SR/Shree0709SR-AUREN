import type { NextRequest } from 'next/server';
import { Types } from 'mongoose';
import { z } from 'zod';
import { getAuthContext, requireUser } from '@/server/auth/session';
import { connectToDatabase } from '@/server/db/connection';
import { errors, handleRoute, ok } from '@/server/http';
import { EventInteractionModel, EventPostModel, EventRegistrationModel } from '@/server/models/EventRegistration';
import LearningEventModel from '@/server/models/LearningEvent';
import { parseJson } from '@/server/validation';

export const dynamic = 'force-dynamic';

type Params = { params: Promise<{ eventId: string }> };

export async function GET(request: NextRequest, { params }: Params) {
  return handleRoute(async () => {
    const { eventId } = await params;
    const auth = await getAuthContext(request);
    await connectToDatabase();
    if (!Types.ObjectId.isValid(eventId)) throw errors.notFound('Event');

    const event = await LearningEventModel.findByIdAndUpdate(
      eventId,
      { $inc: { viewCount: 1 } },
      { new: true },
    ).lean();
    if (!event) throw errors.notFound('Event');

    const isOrganizer = Boolean(auth && String(event.organizer.userId) === auth.userId);
    if (event.status === 'draft' && !isOrganizer) {
      throw errors.notFound('Event');
    }

    const userObjId = auth ? new Types.ObjectId(auth.userId) : null;
    const [reg, interactions, posts, allRegs] = await Promise.all([
      userObjId ? EventRegistrationModel.findOne({ eventId: event._id, userId: userObjId }).lean() : null,
      userObjId ? EventInteractionModel.find({ eventId: event._id, userId: userObjId }).lean() : [],
      EventPostModel.find({ eventId: event._id }).populate('userId', 'name headline').sort({ createdAt: -1 }).lean(),
      isOrganizer
        ? EventRegistrationModel.find({ eventId: event._id }).populate('userId', 'name email headline city').sort({ createdAt: -1 }).lean()
        : [],
    ]);

    const now = Date.now();
    const startMs = new Date(event.startsAt).getTime();
    const endMs = new Date(event.endsAt).getTime();
    const canJoinNow =
      isOrganizer ||
      ((event.status === 'live' || (now >= startMs - 5 * 60 * 1000 && now <= endMs + 3600000)) &&
        (reg?.status === 'approved' || (!event.registrationRequired && event.accessType === 'public')));

    return ok({
      event: {
        ...event,
        id: String(event._id),
        organizer: { ...event.organizer, userId: String(event.organizer.userId) },
        startsAt: event.startsAt.toISOString(),
        endsAt: event.endsAt.toISOString(),
        isOrganizer,
        myRegistrationStatus: reg?.status ?? null,
        isLiked: interactions.some((i) => i.kind === 'like'),
        isSaved: interactions.some((i) => i.kind === 'save'),
        canJoinNow,
      },
      posts: posts.map((p) => {
        const u = p.userId as unknown as { _id?: Types.ObjectId; name?: string; headline?: string } | null;
        return {
          id: String(p._id),
          kind: p.kind,
          body: p.body,
          answered: p.answered,
          upvoteCount: p.upvotes.length,
          user: { id: String(u?._id ?? p.userId), name: u?.name ?? 'User', headline: u?.headline },
          createdAt: p.createdAt.toISOString(),
        };
      }),
      organizerDashboard: isOrganizer
        ? {
            total: allRegs.length,
            pending: allRegs.filter((r) => r.status === 'pending').length,
            approved: allRegs.filter((r) => r.status === 'approved').length,
            rejected: allRegs.filter((r) => r.status === 'rejected').length,
            waitlisted: allRegs.filter((r) => r.status === 'waitlisted').length,
            attended: allRegs.filter((r) => r.attended).length,
            registrations: allRegs.map((r) => {
              const u = r.userId as unknown as { _id?: Types.ObjectId; name?: string; email?: string; headline?: string } | null;
              return {
                id: String(r._id),
                status: r.status,
                attended: r.attended,
                answers: r.answers,
                user: { id: String(u?._id ?? r.userId), name: u?.name ?? 'User', email: u?.email, headline: u?.headline },
                createdAt: r.createdAt.toISOString(),
              };
            }),
          }
        : null,
    });
  });
}

const patchEventSchema = z.object({
  status: z.enum(['draft', 'scheduled', 'published', 'live', 'ended']).optional(),
  title: z.string().trim().min(3).max(200).optional(),
  description: z.string().trim().min(10).max(8000).optional(),
  isFeatured: z.boolean().optional(),
});

export async function PATCH(request: NextRequest, { params }: Params) {
  return handleRoute(async () => {
    const { eventId } = await params;
    const auth = await requireUser(request);
    await connectToDatabase();
    if (!Types.ObjectId.isValid(eventId)) throw errors.notFound('Event');

    const event = await LearningEventModel.findById(eventId);
    if (!event) throw errors.notFound('Event');
    const isOrganizer = String(event.organizer.userId) === auth.userId;
    const isModerator = auth.user.role === 'company_admin';
    if (!isOrganizer && !isModerator) {
      throw errors.forbidden('Only the organizer or moderator can update this event.');
    }

    const body = await parseJson(request, patchEventSchema);
    if (body.status && isOrganizer) event.status = body.status;
    if (body.title && isOrganizer) event.title = body.title;
    if (body.description && isOrganizer) event.description = body.description;
    if (typeof body.isFeatured === 'boolean') {
      event.isFeatured = body.isFeatured && event.accessType === 'public';
    }
    await event.save();

    return ok({
      id: String(event._id),
      status: event.status,
      title: event.title,
      isFeatured: Boolean(event.isFeatured),
    });
  });
}
