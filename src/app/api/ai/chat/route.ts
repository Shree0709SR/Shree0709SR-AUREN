import type { NextRequest } from 'next/server';
import { Types } from 'mongoose';
import { z } from 'zod';
import { aiProvider, buildAuthorizedAISystemPrompt } from '@/server/ai/gemini';
import { rateLimit } from '@/server/auth/rateLimit';
import { requireUser } from '@/server/auth/session';
import { connectToDatabase } from '@/server/db/connection';
import { errors, handleRoute, ok } from '@/server/http';
import AIConversationModel from '@/server/models/AIConversation';
import AIMessageModel from '@/server/models/AIMessage';
import { parseJson } from '@/server/validation';

export const dynamic = 'force-dynamic';

const chatSchema = z.object({
  conversationId: z.string().regex(/^[a-f\d]{24}$/i).optional(),
  prompt: z.string().trim().min(1, 'Enter a prompt.').max(4000),
  section: z.enum(['home', 'learning', 'skills', 'workspace', 'hosting']).default('home'),
  contextId: z.string().trim().optional(),
});

export async function POST(request: NextRequest) {
  return handleRoute(async () => {
    const auth = await requireUser(request);
    rateLimit(`ai:${auth.userId}`, 20, 60 * 1000);
    const body = await parseJson(request, chatSchema);
    await connectToDatabase();

    const userObjId = new Types.ObjectId(auth.userId);
    let conversation = body.conversationId
      ? await AIConversationModel.findOne({ _id: new Types.ObjectId(body.conversationId), userId: userObjId })
      : null;

    if (body.conversationId && !conversation) {
      throw errors.notFound('Conversation');
    }

    if (!conversation) {
      conversation = await AIConversationModel.create({
        userId: userObjId,
        title: body.prompt.slice(0, 60),
        section: body.section,
        contextId: body.contextId,
      });
    }

    const priorMessages = await AIMessageModel.find({ conversationId: conversation._id })
      .sort({ createdAt: 1 })
      .limit(20)
      .lean();

    const userMsg = await AIMessageModel.create({
      conversationId: conversation._id,
      userId: userObjId,
      role: 'user',
      content: body.prompt,
    });

    const systemInstruction = await buildAuthorizedAISystemPrompt({
      userId: auth.userId,
      userName: auth.user.name,
      section: body.section,
      contextId: body.contextId,
    });

    const result = await aiProvider.generate({
      systemInstruction,
      history: priorMessages.map((m) => ({ role: m.role, content: m.content })),
      prompt: body.prompt,
    });

    const aiMsg = await AIMessageModel.create({
      conversationId: conversation._id,
      userId: userObjId,
      role: 'assistant',
      content: result.text,
      model: result.model,
    });

    await AIConversationModel.updateOne(
      { _id: conversation._id },
      { $set: { updatedAt: new Date(), section: body.section } },
    );

    return ok({
      conversation: {
        id: String(conversation._id),
        title: conversation.title,
        section: body.section,
        contextId: conversation.contextId,
        createdAt: conversation.createdAt.toISOString(),
        updatedAt: new Date().toISOString(),
      },
      userMessage: {
        id: String(userMsg._id),
        conversationId: String(conversation._id),
        role: 'user' as const,
        content: userMsg.content,
        createdAt: userMsg.createdAt.toISOString(),
      },
      assistantMessage: {
        id: String(aiMsg._id),
        conversationId: String(conversation._id),
        role: 'assistant' as const,
        content: aiMsg.content,
        model: aiMsg.model,
        createdAt: aiMsg.createdAt.toISOString(),
      },
    });
  });
}
