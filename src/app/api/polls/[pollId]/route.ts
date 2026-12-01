import type { NextRequest } from 'next/server';
import { Types } from 'mongoose';
import { z } from 'zod';
import { requireWorkspaceAccess } from '@/server/rbac';
import { connectToDatabase } from '@/server/db/connection';
import { errors, handleRoute, ok } from '@/server/http';
import DecisionPollModel from '@/server/models/DecisionPoll';
import { pollDTO } from '@/server/serialize';
import { parseJson } from '@/server/validation';

export const dynamic = 'force-dynamic';

type Params = { params: Promise<{ pollId: string }> };

const statusSchema = z.object({ status: z.enum(['open', 'closed']) });

export async function PATCH(request: NextRequest, { params }: Params) {
  return handleRoute(async () => {
    const { pollId } = await params;
    await connectToDatabase();
    if (!Types.ObjectId.isValid(pollId)) throw errors.notFound('Poll');

    const existing = await DecisionPollModel.findById(pollId);
    if (!existing) throw errors.notFound('Poll');

    const access = await requireWorkspaceAccess(request, String(existing.workspaceId));
    if (String(existing.createdBy) !== access.auth.userId && !access.permissions.canManageProjects) {
      throw errors.forbidden('You cannot update this poll.');
    }

    const { status } = await parseJson(request, statusSchema);
    existing.status = status;
    await existing.save();
    await existing.populate('createdBy', 'name email headline city avatar');
    return ok({ poll: pollDTO(existing.toObject(), access.auth.userId) });
  });
}

export async function DELETE(request: NextRequest, { params }: Params) {
  return handleRoute(async () => {
    const { pollId } = await params;
    await connectToDatabase();
    if (!Types.ObjectId.isValid(pollId)) throw errors.notFound('Poll');

    const existing = await DecisionPollModel.findById(pollId).lean();
    if (!existing) throw errors.notFound('Poll');

    const access = await requireWorkspaceAccess(request, String(existing.workspaceId));
    if (String(existing.createdBy) !== access.auth.userId && !access.permissions.canManageWorkspace) {
      throw errors.forbidden('You cannot delete this poll.');
    }

    await DecisionPollModel.deleteOne({ _id: existing._id });
    return ok({ deleted: true, pollId });
  });
}
