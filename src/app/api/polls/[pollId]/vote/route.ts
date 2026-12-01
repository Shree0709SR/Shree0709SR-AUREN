import type { NextRequest } from 'next/server';
import { Types } from 'mongoose';
import { requireWorkspaceAccess } from '@/server/rbac';
import { connectToDatabase } from '@/server/db/connection';
import { errors, handleRoute, ok } from '@/server/http';
import DecisionPollModel from '@/server/models/DecisionPoll';
import { pollDTO } from '@/server/serialize';
import { parseJson, pollVoteSchema } from '@/server/validation';

export const dynamic = 'force-dynamic';

type Params = { params: Promise<{ pollId: string }> };

export async function POST(request: NextRequest, { params }: Params) {
  return handleRoute(async () => {
    const { pollId } = await params;
    await connectToDatabase();
    if (!Types.ObjectId.isValid(pollId)) throw errors.notFound('Poll');

    const poll = await DecisionPollModel.findById(pollId);
    if (!poll) throw errors.notFound('Poll');

    const access = await requireWorkspaceAccess(request, String(poll.workspaceId), [
      'owner',
      'admin',
      'project_manager',
      'member',
    ]);

    if (poll.status !== 'open') {
      throw errors.badRequest('This poll is closed.');
    }

    const { optionId } = await parseJson(request, pollVoteSchema);
    const targetOption = poll.options.find((opt) => opt.id === optionId);
    if (!targetOption) throw errors.badRequest('Invalid poll option.');

    const voterId = new Types.ObjectId(access.auth.userId);
    for (const opt of poll.options) {
      opt.voterIds = opt.voterIds.filter((id) => String(id) !== access.auth.userId);
    }
    targetOption.voterIds.push(voterId);
    await poll.save();

    await poll.populate('createdBy', 'name email headline city avatar');
    return ok({ poll: pollDTO(poll.toObject(), access.auth.userId) });
  });
}
