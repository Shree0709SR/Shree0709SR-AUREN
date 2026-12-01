import type { NextRequest } from 'next/server';
import { Types } from 'mongoose';
import { requireWorkspaceAccess } from '@/server/rbac';
import { connectToDatabase } from '@/server/db/connection';
import { errors, handleRoute, ok } from '@/server/http';
import FileAttachmentModel from '@/server/models/FileAttachment';
import { logActivity } from '@/server/services';
import { storage } from '@/server/storage';

export const dynamic = 'force-dynamic';

type Params = { params: Promise<{ fileId: string }> };

export async function DELETE(request: NextRequest, { params }: Params) {
  return handleRoute(async () => {
    const { fileId } = await params;
    await connectToDatabase();
    if (!Types.ObjectId.isValid(fileId)) throw errors.notFound('File');

    const file = await FileAttachmentModel.findById(fileId).lean();
    if (!file) throw errors.notFound('File');

    const workspaceId = String(file.workspaceId);
    const access = await requireWorkspaceAccess(request, workspaceId);
    const isUploader = String(file.uploaderId) === access.auth.userId;
    if (!isUploader && !access.permissions.canManageProjects) {
      throw errors.forbidden('You do not have permission to delete this file.');
    }

    await storage.remove(file.storageKey);
    await FileAttachmentModel.deleteOne({ _id: file._id });
    await logActivity(workspaceId, access.auth.userId, `deleted file "${file.originalName}"`, 'file', file._id);

    return ok({ deleted: true, fileId });
  });
}
