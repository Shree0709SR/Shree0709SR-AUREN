import type { NextRequest } from 'next/server';
import { Types } from 'mongoose';
import { z } from 'zod';
import { requireUser } from '@/server/auth/session';
import { connectToDatabase } from '@/server/db/connection';
import { ApiError, errors, handleRoute, ok } from '@/server/http';
import SkillExchangeRequestModel from '@/server/models/SkillExchangeRequest';
import SkillSwapModel from '@/server/models/SkillSwap';
import { notifyUsers } from '@/server/services';
import { parseJson } from '@/server/validation';

export const dynamic = 'force-dynamic';

type Params = { params: Promise<{ requestId: string }> };

const respondSchema = z.object({
  action: z.enum(['accept', 'reject', 'cancel']),
});

const MAX_ACTIVE_SWAPS = 5;

export async function POST(request: NextRequest, { params }: Params) {
  return handleRoute(async () => {
    const { requestId } = await params;
    const auth = await requireUser(request);
    await connectToDatabase();
    if (!Types.ObjectId.isValid(requestId)) throw errors.notFound('Swap request');

    const { action } = await parseJson(request, respondSchema);
    const reqDoc = await SkillExchangeRequestModel.findById(requestId);
    if (!reqDoc) throw errors.notFound('Swap request');

    if (reqDoc.status !== 'pending') {
      throw errors.conflict(`This request has already been ${reqDoc.status}.`);
    }

    if (action === 'cancel') {
      if (String(reqDoc.senderId) !== auth.userId) {
        throw errors.forbidden('Only the sender can cancel this request.');
      }
      reqDoc.status = 'cancelled';
      await reqDoc.save();
      return ok({ status: 'cancelled' });
    }

    if (String(reqDoc.receiverId) !== auth.userId) {
      throw errors.forbidden('Only the recipient can accept or reject this request.');
    }

    if (action === 'reject') {
      reqDoc.status = 'rejected';
      await reqDoc.save();
      await notifyUsers([String(reqDoc.senderId)], {
        type: 'swap_rejected',
        title: 'Skill-exchange request declined',
        body: `${auth.user.name} declined your ${reqDoc.teachSkill} ↔ ${reqDoc.learnSkill} request.`,
        href: '/skills',
      });
      return ok({ status: 'rejected' });
    }

    // ACCEPT: Atomically claim the pending request first to prevent simultaneous race conditions
    const claimed = await SkillExchangeRequestModel.findOneAndUpdate(
      { _id: reqDoc._id, status: 'pending' },
      { $set: { status: 'accepted' } },
      { new: true },
    );
    if (!claimed) {
      throw errors.conflict('This request was already processed.');
    }

    // Enforce max 5 active accepted swaps for BOTH participants
    const [senderActive, receiverActive] = await Promise.all([
      SkillSwapModel.countDocuments({ participantIds: reqDoc.senderId, status: 'active' }),
      SkillSwapModel.countDocuments({ participantIds: reqDoc.receiverId, status: 'active' }),
    ]);

    if (senderActive >= MAX_ACTIVE_SWAPS || receiverActive >= MAX_ACTIVE_SWAPS) {
      // Roll back claim so the request stays pending
      await SkillExchangeRequestModel.updateOne({ _id: reqDoc._id }, { $set: { status: 'pending' } });
      throw new ApiError(
        409,
        'SWAP_LIMIT_REACHED',
        receiverActive >= MAX_ACTIVE_SWAPS
          ? `You already have ${MAX_ACTIVE_SWAPS}/${MAX_ACTIVE_SWAPS} active swaps. Complete one before accepting another.`
          : `The sender already has ${MAX_ACTIVE_SWAPS}/${MAX_ACTIVE_SWAPS} active swaps.`,
      );
    }

    const swap = await SkillSwapModel.create({
      requestId: reqDoc._id,
      participantIds: [reqDoc.senderId, reqDoc.receiverId],
      initiatorId: reqDoc.senderId,
      partnerId: reqDoc.receiverId,
      initiatorTeaches: reqDoc.teachSkill,
      partnerTeaches: reqDoc.learnSkill,
      format: reqDoc.format,
      agreementSummary: `${reqDoc.teachSkill} ↔ ${reqDoc.learnSkill} (${reqDoc.proposedAvailability})`,
      status: 'active',
    });

    await SkillExchangeRequestModel.updateOne({ _id: reqDoc._id }, { $set: { swapId: swap._id } });

    await notifyUsers([String(reqDoc.senderId)], {
      type: 'swap_accepted',
      title: `${auth.user.name} accepted your skill swap!`,
      body: `Open My Swap to schedule your ${reqDoc.teachSkill} ↔ ${reqDoc.learnSkill} session.`,
      href: `/skills/swaps/${String(swap._id)}`,
    });

    return ok({ status: 'accepted', swapId: String(swap._id) });
  });
}
