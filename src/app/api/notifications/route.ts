import type { NextRequest } from 'next/server';
import { Types } from 'mongoose';
import { requireUser } from '@/server/auth/session';
import { connectToDatabase } from '@/server/db/connection';
import { handleRoute, ok, parsePagination } from '@/server/http';
import NotificationModel from '@/server/models/Notification';
import { notificationDTO } from '@/server/serialize';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  return handleRoute(async () => {
    const auth = await requireUser(request);
    await connectToDatabase();

    const sp = request.nextUrl.searchParams;
    const filterParam = sp.get('filter') ?? 'all'; // all | unread | <NotificationType>
    const { page, limit, skip } = parsePagination(sp, 30);

    const userObjectId = new Types.ObjectId(auth.userId);
    const query: Record<string, unknown> = { userId: userObjectId };
    if (filterParam === 'unread') {
      query.readAt = null;
    } else if (filterParam !== 'all') {
      query.type = filterParam;
    }

    const [items, total, unreadCount] = await Promise.all([
      NotificationModel.find(query).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
      NotificationModel.countDocuments(query),
      NotificationModel.countDocuments({ userId: userObjectId, readAt: null }),
    ]);

    return ok(
      {
        items: items.map((item) => notificationDTO(item)),
        unreadCount,
      },
      { page, limit, total, totalPages: Math.max(1, Math.ceil(total / limit)) },
    );
  });
}
