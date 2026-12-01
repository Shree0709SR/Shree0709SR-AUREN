import { randomUUID } from 'node:crypto';
import type { NextRequest } from 'next/server';
import { Types } from 'mongoose';
import { requireWorkspaceAccess } from '@/server/rbac';
import { connectToDatabase } from '@/server/db/connection';
import { handleRoute, ok } from '@/server/http';
import DecisionPollModel from '@/server/models/DecisionPoll';
import { pollDTO } from '@/server/serialize';
import { logActivity, notifyWorkspaceMembers } from '@/server/services';
import { parseJson, pollCreateSchema } from '@/server/validation';

export const dynamic = 'force-dynamic';

type Params = { params: Promise<{ workspaceId: string }> };

export async function GET(request: NextRequest, { params }: Params) {
  return handleRoute(async () => {
    const { workspaceId } = await params;
    await connectToDatabase();
    const access = await requireWorkspaceAccess(request, workspaceId);

    const polls = await DecisionPollModel.find({
      workspaceId: new Types.ObjectId(workspaceId),
    })
      .populate('createdBy', 'name email headline city avatar')
      .sort({ status: -1, createdAt: -1 })
      .lean();

    return ok({ items: polls.map((p) => pollDTO(p, access.auth.userId)) });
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
    const body = await parseJson(request, pollCreateSchema);

    const poll = await DecisionPollModel.create({
      workspaceId: new Types.ObjectId(workspaceId),
      projectId: body.projectId ? new Types.ObjectId(body.projectId) : undefined,
      question: body.question,
      options: body.options.map((o) => ({
        id: randomUUID().slice(0, 8),
        label: o.label,
        voterIds: [],
      })),
      status: 'open',
      closesAt: body.closesAt,
      createdBy: new Types.ObjectId(access.auth.userId),
    });

    await Promise.all([
      logActivity(workspaceId, access.auth.userId, `created decision poll "${poll.question}"`, 'poll', poll._id),
      notifyWorkspaceMembers(workspaceId, access.auth.userId, {
        type: 'poll',
        title: `New decision poll in ${String(access.workspace.name)}`,
        body: poll.question,
        href: `/work/${workspaceId}?tab=comms`,
        workspaceId,
      }),
    ]);

    await poll.populate('createdBy', 'name email headline city avatar');
    return ok({ poll: pollDTO(poll.toObject(), access.auth.userId) }, undefined, 201);
  });
}
