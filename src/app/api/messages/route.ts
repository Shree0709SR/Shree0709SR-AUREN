import type { NextRequest } from 'next/server';
import { z } from 'zod';
import { requireUser } from '@/server/auth/session';
import { connectToDatabase } from '@/server/db/connection';
import { errors, handleRoute, ok } from '@/server/http';
import ConnectionModel from '@/server/models/Connection';
import DirectMessageModel from '@/server/models/DirectMessage';
import UserModel from '@/server/models/User';
import { toId, toIso, userSummary } from '@/server/serialize';
import { objectId, parseJson } from '@/server/validation';

export const dynamic = 'force-dynamic';

const sendMessageSchema = z.object({
  recipientId: objectId,
  content: z.string().trim().min(1, 'Message cannot be empty.').max(4000),
});

async function assertMutualConnection(userId: string, peerId: string) {
  const conn = await ConnectionModel.findOne({
    status: 'accepted',
    $or: [
      { requesterId: userId, recipientId: peerId },
      { requesterId: peerId, recipientId: userId },
    ],
  }).lean();
  if (!conn) {
    throw errors.forbidden(
      'Direct messaging is only available between mutual connections. Send and accept a connection request first.'
    );
  }
}

export async function GET(request: NextRequest) {
  return handleRoute(async () => {
    const auth = await requireUser(request);
    await connectToDatabase();

    const peerId = request.nextUrl.searchParams.get('peerId')?.trim();

    const acceptedConnections = await ConnectionModel.find({
      status: 'accepted',
      $or: [{ requesterId: auth.userId }, { recipientId: auth.userId }],
    })
      .sort({ updatedAt: -1 })
      .lean();

    const peerIds = acceptedConnections.map((c) =>
      toId(c.requesterId) === auth.userId ? toId(c.recipientId) : toId(c.requesterId)
    );

    const peerUsers = peerIds.length
      ? await UserModel.find({ _id: { $in: peerIds } })
          .select('name email headline city avatar isVerified isDemo')
          .lean()
      : [];

    const peerMap = new Map(peerUsers.map((u) => [toId(u._id), u]));

    const allRecent = peerIds.length
      ? await DirectMessageModel.find({
          $or: [
            { senderId: auth.userId, recipientId: { $in: peerIds } },
            { senderId: { $in: peerIds }, recipientId: auth.userId },
          ],
        })
          .sort({ createdAt: -1 })
          .lean()
      : [];

    const conversations = peerIds
      .map((pid) => {
        const peer = peerMap.get(pid);
        if (!peer) return null;
        const thread = allRecent.filter(
          (m) =>
            (toId(m.senderId) === auth.userId && toId(m.recipientId) === pid) ||
            (toId(m.senderId) === pid && toId(m.recipientId) === auth.userId)
        );
        const latest = thread[0];
        const unreadCount = thread.filter(
          (m) => toId(m.senderId) === pid && !m.isRead
        ).length;
        return {
          peer: {
            ...userSummary(peer)!,
            isDemo: Boolean(peer.isDemo) || /@auren\.demo$/i.test(String(peer.email ?? '')),
          },
          lastMessage: latest
            ? {
                id: toId(latest._id),
                content: latest.content,
                senderId: toId(latest.senderId),
                createdAt: toIso(latest.createdAt) ?? new Date().toISOString(),
              }
            : null,
          unreadCount,
        };
      })
      .filter(Boolean);

    let messages: Array<{
      id: string;
      senderId: string;
      recipientId: string;
      content: string;
      isRead: boolean;
      createdAt: string;
    }> = [];

    if (peerId) {
      await assertMutualConnection(auth.userId, peerId);
      await DirectMessageModel.updateMany(
        { senderId: peerId, recipientId: auth.userId, isRead: false },
        { $set: { isRead: true } }
      );
      const docs = await DirectMessageModel.find({
        $or: [
          { senderId: auth.userId, recipientId: peerId },
          { senderId: peerId, recipientId: auth.userId },
        ],
      })
        .sort({ createdAt: 1 })
        .limit(200)
        .lean();

      messages = docs.map((m) => ({
        id: toId(m._id),
        senderId: toId(m.senderId),
        recipientId: toId(m.recipientId),
        content: m.content,
        isRead: Boolean(m.isRead),
        createdAt: toIso(m.createdAt) ?? new Date().toISOString(),
      }));
    }

    return ok({
      conversations,
      messages,
      selectedPeerId: peerId || null,
    });
  });
}

export async function POST(request: NextRequest) {
  return handleRoute(async () => {
    const auth = await requireUser(request);
    const body = await parseJson(request, sendMessageSchema);
    if (body.recipientId === auth.userId) {
      throw errors.badRequest('You cannot send a direct message to yourself.');
    }

    await connectToDatabase();
    await assertMutualConnection(auth.userId, body.recipientId);

    const created = await DirectMessageModel.create({
      senderId: auth.userId,
      recipientId: body.recipientId,
      content: body.content,
      isRead: false,
      isDemo: Boolean(auth.user.isDemo),
    });

    return ok(
      {
        message: {
          id: toId(created._id),
          senderId: toId(created.senderId),
          recipientId: toId(created.recipientId),
          content: created.content,
          isRead: created.isRead,
          createdAt: toIso(created.createdAt) ?? new Date().toISOString(),
        },
      },
      undefined,
      201
    );
  });
}
