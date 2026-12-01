import type { NextRequest } from 'next/server';
import { Types } from 'mongoose';
import { z } from 'zod';
import { requireUser } from '@/server/auth/session';
import { connectToDatabase } from '@/server/db/connection';
import { handleRoute, ok } from '@/server/http';
import AIConversationModel from '@/server/models/AIConversation';
import { parseJson } from '@/server/validation';

export const dynamic = 'force-dynamic';

const createConvSchema = z.object({
  title: z.string().trim().min(1).max(160).default('New conversation'),
  section: z.enum(['home', 'learning', 'skills', 'workspace', 'hosting']).default('home'),
  contextId: z.string().trim().optional(),
});

export async function GET(request: NextRequest) {
  return handleRoute(async () => {
    const auth = await requireUser(request);
    await connectToDatabase();

    const items = await AIConversationModel.find({ userId: new Types.ObjectId(auth.userId) })
      .sort({ updatedAt: -1 })
      .limit(30)
      .lean();

    return ok({
      items: items.map((c) => ({
        id: String(c._id),
        title: c.title,
        section: c.section,
        contextId: c.contextId,
        createdAt: c.createdAt.toISOString(),
        updatedAt: c.updatedAt.toISOString(),
      })),
    });
  });
}

export async function POST(request: NextRequest) {
  return handleRoute(async () => {
    const auth = await requireUser(request);
    const body = await parseJson(request, createConvSchema);
    await connectToDatabase();

    const conv = await AIConversationModel.create({
      userId: new Types.ObjectId(auth.userId),
      title: body.title,
      section: body.section,
      contextId: body.contextId,
    });

    return ok(
      {
        conversation: {
          id: String(conv._id),
          title: conv.title,
          section: conv.section,
          contextId: conv.contextId,
          createdAt: conv.createdAt.toISOString(),
          updatedAt: conv.updatedAt.toISOString(),
        },
      },
      undefined,
      201,
    );
  });
}
