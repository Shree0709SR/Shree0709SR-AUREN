import type { NextRequest } from 'next/server';
import { Types } from 'mongoose';
import { requireWorkspaceAccess } from '@/server/rbac';
import { connectToDatabase } from '@/server/db/connection';
import { handleRoute, ok } from '@/server/http';
import AnnouncementModel from '@/server/models/Announcement';
import { announcementDTO } from '@/server/serialize';
import { logActivity, notifyWorkspaceMembers } from '@/server/services';
import { announcementSchema, parseJson } from '@/server/validation';

export const dynamic = 'force-dynamic';

type Params = { params: Promise<{ workspaceId: string }> };

export async function GET(request: NextRequest, { params }: Params) {
  return handleRoute(async () => {
    const { workspaceId } = await params;
    await connectToDatabase();
    await requireWorkspaceAccess(request, workspaceId);

    const docs = await AnnouncementModel.find({
      workspaceId: new Types.ObjectId(workspaceId),
    })
      .populate('authorId', 'name email headline city avatar')
      .sort({ pinned: -1, createdAt: -1 })
      .lean();

    return ok({ items: docs.map((d) => announcementDTO(d)) });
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
    ]);
    const body = await parseJson(request, announcementSchema);

    const item = await AnnouncementModel.create({
      workspaceId: new Types.ObjectId(workspaceId),
      projectId: body.projectId ? new Types.ObjectId(body.projectId) : undefined,
      title: body.title,
      body: body.body,
      pinned: body.pinned,
      authorId: new Types.ObjectId(access.auth.userId),
    });

    await Promise.all([
      logActivity(workspaceId, access.auth.userId, `posted announcement "${item.title}"`, 'announcement', item._id),
      notifyWorkspaceMembers(workspaceId, access.auth.userId, {
        type: 'announcement',
        title: `${String(access.workspace.name)}: ${item.title}`,
        body: item.body.slice(0, 140),
        href: `/work/${workspaceId}?tab=comms`,
        workspaceId,
      }),
    ]);

    await item.populate('authorId', 'name email headline city avatar');
    return ok({ announcement: announcementDTO(item.toObject()) }, undefined, 201);
  });
}
