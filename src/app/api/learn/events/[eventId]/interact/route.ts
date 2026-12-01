import type { NextRequest } from 'next/server';
import { Types } from 'mongoose';
import { z } from 'zod';
import { requireUser } from '@/server/auth/session';
import { connectToDatabase } from '@/server/db/connection';
import { errors, handleRoute, ok } from '@/server/http';
import { EventInteractionModel, EventPostModel } from '@/server/models/EventRegistration';
import LearningEventModel from '@/server/models/LearningEvent';
import { parseJson } from '@/server/validation';

export const dynamic = 'force-dynamic';

type Params = { params: Promise<{ eventId: string }> };

const interactSchema = z.object({
  action: z.enum(['like', 'save', 'question', 'comment']),
  body: z.string().trim().max(4000).optional(),
});

export async function POST(request: NextRequest, { params }: Params) {
  return handleRoute(async () => {
    const { eventId } = await params;
    const auth = await requireUser(request);
    await connectToDatabase();
    if (!Types.ObjectId.isValid(eventId)) throw errors.notFound('Event');

    const event = await LearningEventModel.findById(eventId);
    if (!event) throw errors.notFound('Event');

    const { action, body } = await parseJson(request, interactSchema);
    const userObjId = new Types.ObjectId(auth.userId);

    if (action === 'like' || action === 'save') {
      const existing = await EventInteractionModel.findOne({
        eventId: event._id,
        userId: userObjId,
        kind: action,
      });
      let active = false;
      if (existing) {
        await EventInteractionModel.deleteOne({ _id: existing._id });
        active = false;
      } else {
        await EventInteractionModel.create({ eventId: event._id, userId: userObjId, kind: action });
        active = true;
      }
      if (action === 'like') {
        event.likeCount = await EventInteractionModel.countDocuments({ eventId: event._id, kind: 'like' });
        await event.save();
      }
      return ok({ action, active, likeCount: event.likeCount });
    }

    if (!body || !body.trim()) {
      throw errors.badRequest('Write your message first.');
    }

    const post = await EventPostModel.create({
      eventId: event._id,
      userId: userObjId,
      kind: action,
      body: body.trim(),
    });
    event.commentCount = await EventPostModel.countDocuments({ eventId: event._id });
    await event.save();

    return ok({
      post: {
        id: String(post._id),
        kind: post.kind,
        body: post.body,
        upvoteCount: 0,
        user: { id: auth.userId, name: auth.user.name },
        createdAt: post.createdAt.toISOString(),
      },
      commentCount: event.commentCount,
    }, undefined, 201);
  });
}
