import type { NextRequest } from 'next/server';
import { Types } from 'mongoose';
import { z } from 'zod';
import { requireUser } from '@/server/auth/session';
import { connectToDatabase } from '@/server/db/connection';
import { errors, handleRoute, ok } from '@/server/http';
import NotificationModel from '@/server/models/Notification';
import { notificationDTO } from '@/server/serialize';

export const dynamic = 'force-dynamic';

type Params = { params: Promise<{ notificationId: string }> };

const patchSchema = z.object({ read: z.boolean().default(true) });

export async function PATCH(request: NextRequest, { params }: Params) {
  return handleRoute(async () => {
    const { notificationId } = await params;
    const auth = await requireUser(request);
    await connectToDatabase();
    if (!Types.ObjectId.isValid(notificationId)) throw errors.notFound('Notification');

    let read = true;
    try {
      const raw = await request.json();
      read = patchSchema.parse(raw).read;
    } catch {
      read = true;
    }

    const updated = await NotificationModel.findOneAndUpdate(
      { _id: new Types.ObjectId(notificationId), userId: new Types.ObjectId(auth.userId) },
      { $set: { readAt: read ? new Date() : null } },
      { new: true },
    ).lean();

    if (!updated) throw errors.notFound('Notification');
    return ok({ notification: notificationDTO(updated) });
  });
}

export async function DELETE(request: NextRequest, { params }: Params) {
  return handleRoute(async () => {
    const { notificationId } = await params;
    const auth = await requireUser(request);
    await connectToDatabase();
    if (!Types.ObjectId.isValid(notificationId)) throw errors.notFound('Notification');

    const result = await NotificationModel.deleteOne({
      _id: new Types.ObjectId(notificationId),
      userId: new Types.ObjectId(auth.userId),
    });
    if (result.deletedCount === 0) throw errors.notFound('Notification');

    return ok({ deleted: true, notificationId });
  });
}
