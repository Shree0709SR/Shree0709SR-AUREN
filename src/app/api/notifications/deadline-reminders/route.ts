import type { NextRequest } from 'next/server';
import { connectToDatabase } from '@/server/db/connection';
import { errors, handleRoute, ok } from '@/server/http';
import { emitDueTaskReminders } from '@/server/services';

export const dynamic = 'force-dynamic';

export async function POST(request: NextRequest) {
  return handleRoute(async () => {
    const secret = process.env.CRON_SECRET;
    const supplied = request.headers.get('x-cron-secret');
    if (!secret || supplied !== secret) {
      throw errors.unauthorized();
    }
    await connectToDatabase();
    const remindersCreated = await emitDueTaskReminders();
    return ok({ remindersCreated });
  });
}
