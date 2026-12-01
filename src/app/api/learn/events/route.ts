import { randomUUID } from 'node:crypto';
import type { NextRequest } from 'next/server';
import { Types } from 'mongoose';
import { z } from 'zod';
import { requireUser } from '@/server/auth/session';
import { connectToDatabase } from '@/server/db/connection';
import { errors, handleRoute, ok } from '@/server/http';
import LearningEventModel from '@/server/models/LearningEvent';
import UserFollowModel from '@/server/models/UserFollow';
import { notifyUsers } from '@/server/services';
import { parseJson } from '@/server/validation';

export const dynamic = 'force-dynamic';

const createEventSchema = z.object({
  eventType: z.enum(['live_session', 'webinar']),
  title: z.string().trim().min(3).max(200),
  description: z.string().trim().min(10).max(8000),
  category: z.string().trim().min(2).max(80),
  topic: z.string().trim().max(120).default(''),
  audienceTag: z.enum(['technical', 'professional', 'student', 'general']).default('general'),
  isWorkshop: z.boolean().default(false),
  isFree: z.boolean().default(true),
  price: z.number().min(0).default(0),
  coverImage: z.string().trim().max(500).optional(),
  promoVideoUrl: z.string().trim().max(500).optional(),
  language: z.string().trim().default('English'),
  objectives: z.array(z.string().trim()).default([]),
  prerequisites: z.array(z.string().trim()).default([]),
  agenda: z.array(z.string().trim()).default([]),
  tags: z.array(z.string().trim()).default([]),
  organization: z.string().trim().max(160).optional(),
  organizerEmail: z.string().trim().optional(),
  organizerBio: z.string().trim().max(1000).optional(),
  coHosts: z.array(z.string().trim()).default([]),
  promoters: z.array(z.string().trim()).default([]),
  contactInfo: z.string().trim().max(300).optional(),
  speakers: z.array(z.object({ name: z.string().trim(), role: z.string().trim(), bio: z.string().optional() })).default([]),
  startsAt: z.coerce.date(),
  endsAt: z.coerce.date(),
  timeZone: z.string().trim().default('Asia/Kolkata'),
  registrationOpensAt: z.coerce.date().optional(),
  registrationClosesAt: z.coerce.date().optional(),
  reminderSchedule: z.array(z.string()).default(['24h', '1h']),
  accessType: z.enum(['public', 'restricted', 'limited_seat', 'selected_attendee', 'followers_only']).default('public'),
  maxParticipants: z.number().int().min(1).max(10000).default(100),
  registrationRequired: z.boolean().default(true),
  approvalRequired: z.boolean().default(false),
  studentOnly: z.boolean().default(false),
  requiredSkills: z.array(z.string().trim()).default([]),
  allowedOrganizations: z.array(z.string().trim()).default([]),
  customQuestions: z.array(z.string().trim()).default([]),
  terms: z.string().trim().optional(),
  attendanceRequirement: z.string().trim().optional(),
  waitlistEnabled: z.boolean().default(true),
  invitedUserIds: z.array(z.string().regex(/^[a-f\d]{24}$/i)).default([]),
  moderation: z.object({
    requireCamera: z.boolean().default(false),
    requireMic: z.boolean().default(false),
    allowScreenShare: z.boolean().default(true),
    allowChat: z.boolean().default(true),
  }).default({ requireCamera: false, requireMic: false, allowScreenShare: true, allowChat: true }),
  status: z.enum(['draft', 'scheduled', 'published', 'live']).default('published'),
});

export async function POST(request: NextRequest) {
  return handleRoute(async () => {
    const auth = await requireUser(request);
    const body = await parseJson(request, createEventSchema);
    await connectToDatabase();

    if (body.endsAt.getTime() <= body.startsAt.getTime()) {
      throw errors.badRequest('Event end time must be after start time.');
    }

    // Prevent overlapping scheduled events by the same organizer
    if (body.status !== 'draft') {
      const overlap = await LearningEventModel.findOne({
        'organizer.userId': new Types.ObjectId(auth.userId),
        status: { $in: ['published', 'scheduled', 'live'] },
        startsAt: { $lt: body.endsAt },
        endsAt: { $gt: body.startsAt },
      }).lean();
      if (overlap) {
        throw errors.conflict(`You already have "${overlap.title}" scheduled during that time window.`);
      }
    }

    const roomName = `auren-${body.eventType}-${randomUUID().slice(0, 10)}`;
    const event = await LearningEventModel.create({
      eventType: body.eventType,
      title: body.title,
      description: body.description,
      category: body.category,
      topic: body.topic,
      audienceTag: body.audienceTag,
      isWorkshop: body.isWorkshop,
      isFree: body.isFree,
      price: body.isFree ? 0 : body.price,
      coverImage: body.coverImage,
      promoVideoUrl: body.promoVideoUrl,
      language: body.language,
      objectives: body.objectives,
      prerequisites: body.prerequisites,
      agenda: body.agenda,
      tags: body.tags,
      organizer: {
        userId: new Types.ObjectId(auth.userId),
        name: auth.user.name,
        organization: body.organization,
        email: body.organizerEmail || auth.user.email,
        bio: body.organizerBio,
        coHosts: body.coHosts,
        promoters: body.promoters,
        contactInfo: body.contactInfo,
      },
      speakers: body.speakers,
      startsAt: body.startsAt,
      endsAt: body.endsAt,
      timeZone: body.timeZone,
      registrationOpensAt: body.registrationOpensAt,
      registrationClosesAt: body.registrationClosesAt,
      reminderSchedule: body.reminderSchedule,
      accessType: body.accessType,
      maxParticipants: body.maxParticipants,
      registrationRequired: body.registrationRequired,
      approvalRequired: body.approvalRequired || body.accessType === 'selected_attendee',
      studentOnly: body.studentOnly,
      requiredSkills: body.requiredSkills,
      allowedOrganizations: body.allowedOrganizations,
      customQuestions: body.customQuestions,
      terms: body.terms,
      attendanceRequirement: body.attendanceRequirement,
      waitlistEnabled: body.waitlistEnabled,
      invitedUserIds: body.invitedUserIds.map((id) => new Types.ObjectId(id)),
      moderation: body.moderation,
      status: body.eventType === 'live_session' && body.status === 'published' ? 'live' : body.status,
      livekitRoomName: roomName,
    });

    // Notify invited users and followers when published/live
    if (event.status !== 'draft') {
      const followers = await UserFollowModel.find({ followingId: new Types.ObjectId(auth.userId) })
        .select('followerId')
        .lean();
      const targets = [
        ...body.invitedUserIds,
        ...(event.accessType !== 'restricted' ? followers.map((f) => String(f.followerId)) : []),
      ];
      await notifyUsers(targets, {
        type: 'event_published',
        title: `${event.eventType === 'live_session' ? 'Live Now' : 'New Event'}: ${event.title}`,
        body: `${auth.user.name} published "${event.title}".`,
        href: `/learn/talks/${String(event._id)}`,
      });
    }

    return ok(
      {
        event: {
          id: String(event._id),
          eventType: event.eventType,
          title: event.title,
          status: event.status,
          livekitRoomName: event.livekitRoomName,
          startsAt: event.startsAt.toISOString(),
          endsAt: event.endsAt.toISOString(),
        },
      },
      undefined,
      201,
    );
  });
}
