import type { NextRequest } from 'next/server';
import { Types } from 'mongoose';
import { requireWorkspaceAccess } from '@/server/rbac';
import { connectToDatabase } from '@/server/db/connection';
import { handleRoute, ok } from '@/server/http';
import MeetingModel from '@/server/models/Meeting';
import { meetingDTO } from '@/server/serialize';
import { logActivity, notifyWorkspaceMembers } from '@/server/services';
import { meetingSchema, parseJson } from '@/server/validation';

export const dynamic = 'force-dynamic';

type Params = { params: Promise<{ workspaceId: string }> };

export async function GET(request: NextRequest, { params }: Params) {
  return handleRoute(async () => {
    const { workspaceId } = await params;
    await connectToDatabase();
    await requireWorkspaceAccess(request, workspaceId);

    const meetings = await MeetingModel.find({
      workspaceId: new Types.ObjectId(workspaceId),
    })
      .populate('createdBy', 'name email headline city avatar')
      .sort({ startsAt: 1 })
      .lean();

    return ok({ items: meetings.map((m) => meetingDTO(m)) });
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
    const body = await parseJson(request, meetingSchema);

    const meeting = await MeetingModel.create({
      workspaceId: new Types.ObjectId(workspaceId),
      projectId: body.projectId ? new Types.ObjectId(body.projectId) : undefined,
      title: body.title,
      startsAt: body.startsAt,
      durationMinutes: body.durationMinutes,
      meetingUrl: body.meetingUrl || undefined,
      notes: body.notes || undefined,
      attendeeIds: body.attendeeIds.map((id) => new Types.ObjectId(id)),
      status: body.status,
      createdBy: new Types.ObjectId(access.auth.userId),
    });

    await Promise.all([
      logActivity(workspaceId, access.auth.userId, `scheduled meeting "${meeting.title}"`, 'meeting', meeting._id),
      notifyWorkspaceMembers(workspaceId, access.auth.userId, {
        type: 'project_updated',
        title: `Meeting scheduled: ${meeting.title}`,
        body: `${access.auth.user.name} scheduled "${meeting.title}" in ${String(access.workspace.name)}.`,
        href: `/work/${workspaceId}?tab=meetings`,
        workspaceId,
      }),
    ]);

    await meeting.populate('createdBy', 'name email headline city avatar');
    return ok({ meeting: meetingDTO(meeting.toObject()) }, undefined, 201);
  });
}
