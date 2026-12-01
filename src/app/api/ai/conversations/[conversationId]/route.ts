import type { NextRequest } from 'next/server';
import { Types } from 'mongoose';
import { requireUser } from '@/server/auth/session';
import { connectToDatabase } from '@/server/db/connection';
import { errors, handleRoute, ok } from '@/server/http';
import AIConversationModel from '@/server/models/AIConversation';
import AIMessageModel from '@/server/models/AIMessage';

export const dynamic = 'force-dynamic';

type Params = { params: Promise<{ conversationId: string }> };

export async function GET(request: NextRequest, { params }: Params) {
  return handleRoute(async () => {
    const { conversationId } = await params;
    const auth = await requireUser(request);
    await connectToDatabase();
    if (!Types.ObjectId.isValid(conversationId)) throw errors.notFound('Conversation');

    const conv = await AIConversationModel.findOne({
      _id: new Types.ObjectId(conversationId),
      userId: new Types.ObjectId(auth.userId),
    }).lean();
    if (!conv) throw errors.notFound('Conversation');

    const messages = await AIMessageModel.find({ conversationId: conv._id })
      .sort({ createdAt: 1 })
      .lean();

    return ok({
      conversation: {
        id: String(conv._id),
        title: conv.title,
        section: conv.section,
        contextId: conv.contextId,
        createdAt: conv.createdAt.toISOString(),
        updatedAt: conv.updatedAt.toISOString(),
      },
      messages: messages.map((m) => ({
        id: String(m._id),
        conversationId: String(m.conversationId),
        role: m.role,
        content: m.content,
        model: m.model,
        createdAt: m.createdAt.toISOString(),
      })),
    });
  });
}

export async function DELETE(request: NextRequest, { params }: Params) {
  return handleRoute(async () => {
    const { conversationId } = await params;
    const auth = await requireUser(request);
    await connectToDatabase();
    if (!Types.ObjectId.isValid(conversationId)) throw errors.notFound('Conversation');

    const conv = await AIConversationModel.findOne({
      _id: new Types.ObjectId(conversationId),
      userId: new Types.ObjectId(auth.userId),
    }).lean();
    if (!conv) throw errors.notFound('Conversation');

    await Promise.all([
      AIMessageModel.deleteMany({ conversationId: conv._id }),
      AIConversationModel.deleteOne({ _id: conv._id }),
    ]);

    return ok({ deleted: true, conversationId });
  });
}
