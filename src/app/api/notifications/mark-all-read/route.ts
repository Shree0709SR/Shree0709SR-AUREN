import type { NextRequest } from 'next/server';
import { Types } from 'mongoose';
import { requireUser } from '@/server/auth/session';
import { connectToDatabase } from '@/server/db/connection';
import { handleRoute, ok } from '@/server/http';
import NotificationModel from '@/server/models/Notification';

export const dynamic = 'force-dynamic';

export async function POST(request: NextRequest) {
  return handleRoute(async () => {
    const auth = await requireUser(request);
    await connectToDatabase();

    await NotificationModel.updateMany(
      { userId: new Types.ObjectId(auth.userId), readAt: null },
      { $set: { readAt: new Date() } },
    );

    return ok({ markedAllRead: true });
  });
}
