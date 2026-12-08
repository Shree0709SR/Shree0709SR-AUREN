import type { NextRequest } from 'next/server';
import { z } from 'zod';
import { requireUser } from '@/server/auth/session';
import { connectToDatabase } from '@/server/db/connection';
import { handleRoute, ok } from '@/server/http';
import RtcSignalModel from '@/server/models/RtcSignal';
import { parseJson } from '@/server/validation';

export const dynamic = 'force-dynamic';

const signalSchema = z.object({
  roomName: z.string().trim().min(3).max(160),
  targetId: z.string().trim().max(80).optional(),
  kind: z.enum(['join', 'offer', 'answer', 'ice', 'leave']),
  payload: z.unknown().optional(),
});

export async function GET(request: NextRequest) {
  return handleRoute(async () => {
    const auth = await requireUser(request);
    const roomName = (request.nextUrl.searchParams.get('roomName') ?? '').trim();
    const sinceRaw = request.nextUrl.searchParams.get('since');
    const since = sinceRaw ? new Date(sinceRaw) : new Date(Date.now() - 60_000);

    await connectToDatabase();
    const signals = await RtcSignalModel.find({
      roomName,
      senderId: { $ne: auth.userId },
      createdAt: { $gt: Number.isNaN(since.getTime()) ? new Date(Date.now() - 60_000) : since },
      $or: [{ targetId: { $exists: false } }, { targetId: null }, { targetId: auth.userId }],
    })
      .sort({ createdAt: 1 })
      .limit(100)
      .lean();

    return ok({
      signals: signals.map((s) => ({
        id: String(s._id),
        senderId: s.senderId,
        senderName: s.senderName,
        targetId: s.targetId,
        kind: s.kind,
        payload: s.payload,
        createdAt: s.createdAt.toISOString(),
      })),
    });
  });
}

export async function POST(request: NextRequest) {
  return handleRoute(async () => {
    const auth = await requireUser(request);
    const body = await parseJson(request, signalSchema);
    await connectToDatabase();

    const doc = await RtcSignalModel.create({
      roomName: body.roomName,
      senderId: auth.userId,
      senderName: auth.user.name,
      targetId: body.targetId,
      kind: body.kind,
      payload: body.payload,
      expiresAt: new Date(Date.now() + 60 * 60 * 1000),
    });

    return ok({ id: String(doc._id), createdAt: doc.createdAt.toISOString() }, undefined, 201);
  });
}
