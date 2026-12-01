import type { NextRequest } from 'next/server';
import { Types } from 'mongoose';
import { requireWorkspaceAccess } from '@/server/rbac';
import { connectToDatabase } from '@/server/db/connection';
import { errors, handleRoute, ok } from '@/server/http';
import FileAttachmentModel from '@/server/models/FileAttachment';
import { attachmentDTO } from '@/server/serialize';
import { logActivity } from '@/server/services';
import { storage } from '@/server/storage';

export const dynamic = 'force-dynamic';

type Params = { params: Promise<{ workspaceId: string }> };

const BLOCKED_EXTENSIONS = new Set(['.exe', '.bat', '.cmd', '.sh', '.ps1', '.msi', '.dll', '.vbs', '.js']);

export async function GET(request: NextRequest, { params }: Params) {
  return handleRoute(async () => {
    const { workspaceId } = await params;
    await connectToDatabase();
    await requireWorkspaceAccess(request, workspaceId);

    const sp = request.nextUrl.searchParams;
    const projectId = sp.get('projectId') ?? '';
    const taskId = sp.get('taskId') ?? '';

    const filter: Record<string, unknown> = { workspaceId: new Types.ObjectId(workspaceId) };
    if (projectId && Types.ObjectId.isValid(projectId)) filter.projectId = new Types.ObjectId(projectId);
    if (taskId && Types.ObjectId.isValid(taskId)) filter.taskId = new Types.ObjectId(taskId);

    const files = await FileAttachmentModel.find(filter)
      .populate('uploaderId', 'name email headline city avatar')
      .sort({ createdAt: -1 })
      .lean();

    return ok({ items: files.map((f) => attachmentDTO(f)) });
  });
}

export async function POST(request: NextRequest, { params }: Params) {
  return handleRoute(async () => {
    const { workspaceId } = await params;
    await connectToDatabase();
    const access = await requireWorkspaceAccess(request, workspaceId, [
      'owner',
      'admin',
      'project_manager',
      'member',
    ]);

    const formData = await request.formData();
    const file = formData.get('file');
    if (!(file instanceof File) || file.size === 0) {
      throw errors.badRequest('Attach a non-empty file to upload.');
    }

    const dotIdx = file.name.lastIndexOf('.');
    const ext = dotIdx >= 0 ? file.name.slice(dotIdx).toLowerCase() : '';
    if (BLOCKED_EXTENSIONS.has(ext)) {
      throw errors.badRequest('Executable or script files are not allowed.');
    }

    const rawProjectId = formData.get('projectId');
    const rawTaskId = formData.get('taskId');
    const projectId =
      typeof rawProjectId === 'string' && Types.ObjectId.isValid(rawProjectId)
        ? new Types.ObjectId(rawProjectId)
        : undefined;
    const taskId =
      typeof rawTaskId === 'string' && Types.ObjectId.isValid(rawTaskId)
        ? new Types.ObjectId(rawTaskId)
        : undefined;

    const stored = await storage.save(file);
    const attachment = await FileAttachmentModel.create({
      workspaceId: new Types.ObjectId(workspaceId),
      projectId,
      taskId,
      uploaderId: new Types.ObjectId(access.auth.userId),
      originalName: stored.originalName,
      storedName: stored.storedName,
      storageKey: stored.storageKey,
      mimeType: stored.mimeType,
      size: stored.size,
    });

    await logActivity(workspaceId, access.auth.userId, `uploaded file "${stored.originalName}"`, 'file', attachment._id);
    await attachment.populate('uploaderId', 'name email headline city avatar');

    return ok({ attachment: attachmentDTO(attachment.toObject()) }, undefined, 201);
  });
}
