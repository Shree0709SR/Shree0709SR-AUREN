import type { NextRequest } from 'next/server';
import { Types } from 'mongoose';
import { z } from 'zod';
import { requireUser } from '@/server/auth/session';
import { connectToDatabase } from '@/server/db/connection';
import { errors, handleRoute, ok } from '@/server/http';
import { EventRegistrationModel } from '@/server/models/EventRegistration';
import LearningEventModel from '@/server/models/LearningEvent';
import MeetingModel from '@/server/models/Meeting';
import SwapSessionModel from '@/server/models/SwapSession';
import WorkspaceMembershipModel from '@/server/models/WorkspaceMembership';
import { parseJson } from '@/server/validation';
import { mintLiveKitToken } from '@/server/video/livekit';

export const dynamic = 'force-dynamic';

const tokenReqSchema = z.object({
  kind: z.enum(['learning_event', 'swap_session', 'workspace_meeting']),
  targetId: z.string().regex(/^[a-f\d]{24}$/i, 'Invalid target ID.'),
});

function hasLiveKitConfig(): boolean {
  return Boolean(
    process.env.LIVEKIT_URL?.trim() &&
      process.env.LIVEKIT_API_KEY?.trim() &&
      process.env.LIVEKIT_API_SECRET?.trim()
  );
}

const EARLY_JOIN_MS = 5 * 60 * 1000;

export async function POST(request: NextRequest) {
  return handleRoute(async () => {
    const auth = await requireUser(request);
    const { kind, targetId } = await parseJson(request, tokenReqSchema);
    await connectToDatabase();

    const now = Date.now();
    const userObjId = new Types.ObjectId(auth.userId);

    if (kind === 'learning_event') {
      const event = await LearningEventModel.findById(targetId).lean();
      if (!event) throw errors.notFound('Learning event');

      const isOrganizer = String(event.organizer.userId) === auth.userId;
      if (!isOrganizer) {
        if (event.status === 'draft' || event.status === 'ended') {
          throw errors.forbidden('This event is not currently open.');
        }
        const reg = await EventRegistrationModel.findOne({
          eventId: event._id,
          userId: userObjId,
        }).lean();

        const allowedPublic = !event.registrationRequired && event.accessType === 'public';
        if (!allowedPublic && reg?.status !== 'approved') {
          throw errors.forbidden('Only approved participants can join this live room.');
        }

        const startMs = new Date(event.startsAt).getTime();
        const endMs = new Date(event.endsAt).getTime();
        if (event.status !== 'live' && now < startMs - EARLY_JOIN_MS) {
          throw errors.forbidden(
            `Joining opens 5 minutes before the scheduled start (${new Date(event.startsAt).toISOString()}).`,
          );
        }
        if (now > endMs + 60 * 60 * 1000) {
          throw errors.forbidden('This event session has already ended.');
        }
      }

      if (!hasLiveKitConfig()) {
        return ok({
          mode: 'webrtc_p2p' as const,
          roomName: event.livekitRoomName,
          isHost: isOrganizer,
          userId: auth.userId,
          userName: auth.user.name,
          moderation: event.moderation,
        });
      }

    const { token, serverUrl } = await mintLiveKitToken({
        roomName: event.livekitRoomName,
        participantIdentity: auth.userId,
        participantName: auth.user.name,
        canPublish: isOrganizer || event.eventType === 'live_session' || event.moderation.allowScreenShare,
        canPublishData: event.moderation.allowChat,
        isHost: isOrganizer,
      });

      return ok({
        mode: 'livekit' as const,
        token,
        serverUrl,
        roomName: event.livekitRoomName,
        isHost: isOrganizer,
        userId: auth.userId,
        userName: auth.user.name,
        moderation: event.moderation,
      });
    }

    if (kind === 'workspace_meeting') {
      const meeting = await MeetingModel.findById(targetId).lean();
      if (!meeting) throw errors.notFound('Workspace meeting');
      const membership = await WorkspaceMembershipModel.findOne({
        workspaceId: meeting.workspaceId,
        userId: userObjId,
        status: 'active',
      }).lean();
      if (!membership) {
        throw errors.forbidden('You must be an active member of this workspace to join the meeting.');
      }
      if (meeting.status === 'cancelled') {
        throw errors.forbidden('This meeting has been cancelled.');
      }
      const roomName = `growly-meeting-${String(meeting._id)}`;
      const isHost = String(meeting.createdBy) === auth.userId || membership.role === 'owner' || membership.role === 'admin';

      if (!hasLiveKitConfig()) {
        return ok({
          mode: 'webrtc_p2p' as const,
          roomName,
          isHost,
          userId: auth.userId,
          userName: auth.user.name,
        });
      }

    const { token, serverUrl } = await mintLiveKitToken({
        roomName,
        participantIdentity: auth.userId,
        participantName: auth.user.name,
        canPublish: true,
        canPublishData: true,
        isHost,
      });

      return ok({
        mode: 'livekit' as const,
        token,
        serverUrl,
        roomName,
        isHost,
        userId: auth.userId,
        userName: auth.user.name,
      });
    }

    // swap_session
    const session = await SwapSessionModel.findById(targetId).lean();
    if (!session) throw errors.notFound('Swap session');

    const isParticipant = session.participantIds.some((id) => String(id) === auth.userId);
    if (!isParticipant) {
      throw errors.forbidden('You are not a participant in this skill-swap session.');
    }
    if (session.status !== 'confirmed') {
      throw errors.forbidden('Only confirmed swap sessions can be joined.');
    }

    const startMs = new Date(session.startsAt).getTime();
    const endMs = new Date(session.endsAt).getTime();
    if (now < startMs - EARLY_JOIN_MS) {
      throw errors.forbidden(
        `Session room opens 5 minutes before scheduled start (${new Date(session.startsAt).toISOString()}).`,
      );
    }
    if (now > endMs + 60 * 60 * 1000) {
      throw errors.forbidden('This swap session window has ended.');
    }

    if (!hasLiveKitConfig()) {
      return ok({
        mode: 'webrtc_p2p' as const,
        roomName: session.livekitRoomName,
        isHost: String(session.proposerId) === auth.userId,
        userId: auth.userId,
        userName: auth.user.name,
      });
    }

    const { token, serverUrl } = await mintLiveKitToken({
      roomName: session.livekitRoomName,
      participantIdentity: auth.userId,
      participantName: auth.user.name,
      canPublish: true,
      canPublishData: true,
      isHost: String(session.proposerId) === auth.userId,
    });

    return ok({
      token,
      serverUrl,
      roomName: session.livekitRoomName,
      isHost: String(session.proposerId) === auth.userId,
    });
  });
}
