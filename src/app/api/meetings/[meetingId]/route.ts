import type { NextRequest } from 'next/server';
import { Types } from 'mongoose';
import { requireWorkspaceAccess } from '@/server/rbac';
import { connectToDatabase } from '@/server/db/connection';
import { errors, handleRoute, ok } from '@/server/http';
import MeetingModel from '@/server/models/Meeting';
import { meetingDTO } from '@/server/serialize';
import { meetingUpdateSchema, parseJson } from '@/server/validation';

export const dynamic = 'force-dynamic';

type Params = { params: Promise<{ meetingId: string }> };

export async function PATCH(request: NextRequest, { params }: Params) {
  return handleRoute(async () => {
    const { meetingId } = await params;
    await connectToDatabase();
    if (!Types.ObjectId.isValid(meetingId)) throw errors.notFound('Meeting');

    const existing = await MeetingModel.findById(meetingId).lean();
    if (!existing) throw errors.notFound('Meeting');

    const access = await requireWorkspaceAccess(request, String(existing.workspaceId));
    if (String(existing.createdBy) !== access.auth.userId && !access.permissions.canManageProjects) {
      throw errors.forbidden('You cannot update this meeting.');
    }

    const body = await parseJson(request, meetingUpdateSchema);
    const updated = await MeetingModel.findByIdAndUpdate(
      meetingId,
      { $set: body },
      { new: true, runValidators: true },
    )
      .populate('createdBy', 'name email headline city avatar')
      .lean();
    if (!updated) throw errors.notFound('Meeting');

    return ok({ meeting: meetingDTO(updated) });
  });
}

export async function DELETE(request: NextRequest, { params }: Params) {
  return handleRoute(async () => {
    const { meetingId } = await params;
    await connectToDatabase();
    if (!Types.ObjectId.isValid(meetingId)) throw errors.notFound('Meeting');

    const existing = await MeetingModel.findById(meetingId).lean();
    if (!existing) throw errors.notFound('Meeting');

    const access = await requireWorkspaceAccess(request, String(existing.workspaceId));
    if (String(existing.createdBy) !== access.auth.userId && !access.permissions.canManageProjects) {
      throw errors.forbidden('You cannot delete this meeting.');
    }

    await MeetingModel.deleteOne({ _id: existing._id });
    return ok({ deleted: true, meetingId });
  });
}
