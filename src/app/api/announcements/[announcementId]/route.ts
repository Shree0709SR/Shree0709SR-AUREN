import type { NextRequest } from 'next/server';
import { Types } from 'mongoose';
import { requireWorkspaceAccess } from '@/server/rbac';
import { connectToDatabase } from '@/server/db/connection';
import { errors, handleRoute, ok } from '@/server/http';
import AnnouncementModel from '@/server/models/Announcement';
import { announcementDTO } from '@/server/serialize';
import { announcementUpdateSchema, parseJson } from '@/server/validation';

export const dynamic = 'force-dynamic';

type Params = { params: Promise<{ announcementId: string }> };

export async function PATCH(request: NextRequest, { params }: Params) {
  return handleRoute(async () => {
    const { announcementId } = await params;
    await connectToDatabase();
    if (!Types.ObjectId.isValid(announcementId)) throw errors.notFound('Announcement');

    const existing = await AnnouncementModel.findById(announcementId).lean();
    if (!existing) throw errors.notFound('Announcement');

    await requireWorkspaceAccess(request, String(existing.workspaceId), [
      'owner',
      'admin',
      'project_manager',
    ]);
    const body = await parseJson(request, announcementUpdateSchema);

    const updated = await AnnouncementModel.findByIdAndUpdate(
      announcementId,
      { $set: body },
      { new: true, runValidators: true },
    )
      .populate('authorId', 'name email headline city avatar')
      .lean();
    if (!updated) throw errors.notFound('Announcement');

    return ok({ announcement: announcementDTO(updated) });
  });
}

export async function DELETE(request: NextRequest, { params }: Params) {
  return handleRoute(async () => {
    const { announcementId } = await params;
    await connectToDatabase();
    if (!Types.ObjectId.isValid(announcementId)) throw errors.notFound('Announcement');

    const existing = await AnnouncementModel.findById(announcementId).lean();
    if (!existing) throw errors.notFound('Announcement');

    const access = await requireWorkspaceAccess(request, String(existing.workspaceId));
    const isAuthor = String(existing.authorId) === access.auth.userId;
    if (!isAuthor && !access.permissions.canPostAnnouncements) {
      throw errors.forbidden('You do not have permission to delete this announcement.');
    }

    await AnnouncementModel.deleteOne({ _id: existing._id });
    return ok({ deleted: true, announcementId });
  });
}
