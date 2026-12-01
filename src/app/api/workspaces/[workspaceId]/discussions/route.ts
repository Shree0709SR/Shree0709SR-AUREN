import type { NextRequest } from 'next/server';
import { Types } from 'mongoose';
import { requireWorkspaceAccess } from '@/server/rbac';
import { connectToDatabase } from '@/server/db/connection';
import { handleRoute, ok } from '@/server/http';
import CommentModel from '@/server/models/Comment';
import DiscussionModel from '@/server/models/Discussion';
import { discussionDTO } from '@/server/serialize';
import { logActivity } from '@/server/services';
import { discussionSchema, parseJson } from '@/server/validation';

export const dynamic = 'force-dynamic';

type Params = { params: Promise<{ workspaceId: string }> };

export async function GET(request: NextRequest, { params }: Params) {
  return handleRoute(async () => {
    const { workspaceId } = await params;
    await connectToDatabase();
    await requireWorkspaceAccess(request, workspaceId);

    const channel = request.nextUrl.searchParams.get('channel') ?? '';
    const filter: Record<string, unknown> = { workspaceId: new Types.ObjectId(workspaceId) };
    if (channel && channel !== 'all') filter.channel = channel.toLowerCase();

    const discussions = await DiscussionModel.find(filter)
      .populate('createdBy', 'name email headline city avatar')
      .sort({ updatedAt: -1 })
      .lean();

    const ids = discussions.map((d) => d._id);
    const counts = ids.length
      ? await CommentModel.aggregate<{ _id: Types.ObjectId; count: number }>([
          { $match: { targetType: 'discussion', targetId: { $in: ids } } },
          { $group: { _id: '$targetId', count: { $sum: 1 } } },
        ])
      : [];
    const countMap = new Map(counts.map((c) => [String(c._id), c.count]));

    return ok({
      items: discussions.map((d) => discussionDTO(d, countMap.get(String(d._id)) ?? 0)),
    });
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
    const body = await parseJson(request, discussionSchema);

    const discussion = await DiscussionModel.create({
      workspaceId: new Types.ObjectId(workspaceId),
      projectId: body.projectId ? new Types.ObjectId(body.projectId) : undefined,
      channel: body.channel || 'general',
      title: body.title,
      createdBy: new Types.ObjectId(access.auth.userId),
    });

    await logActivity(
      workspaceId,
      access.auth.userId,
      `started discussion "${discussion.title}" in #${discussion.channel}`,
      'discussion',
      discussion._id,
    );

    await discussion.populate('createdBy', 'name email headline city avatar');
    return ok({ discussion: discussionDTO(discussion.toObject(), 0) }, undefined, 201);
  });
}
