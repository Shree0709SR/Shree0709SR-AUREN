import type { NextRequest } from 'next/server';
import { Types } from 'mongoose';
import { z } from 'zod';
import { requireUser } from '@/server/auth/session';
import { connectToDatabase } from '@/server/db/connection';
import { ApiError, errors, handleRoute, ok } from '@/server/http';
import SkillExchangeRequestModel from '@/server/models/SkillExchangeRequest';
import UserModel from '@/server/models/User';
import UserProfileModel from '@/server/models/UserProfile';
import { notifyUsers } from '@/server/services';
import { parseJson } from '@/server/validation';

export const dynamic = 'force-dynamic';

const createReqSchema = z.object({
  receiverId: z.string().regex(/^[a-f\d]{24}$/i, 'Invalid receiver ID.'),
  teachSkill: z.string().trim().min(1).max(100),
  learnSkill: z.string().trim().min(1).max(100),
  format: z.enum(['video', 'chat', 'hybrid']).default('video'),
  proposedAvailability: z.string().trim().min(2).max(300),
  message: z.string().trim().max(1500).optional(),
});

export async function POST(request: NextRequest) {
  return handleRoute(async () => {
    const auth = await requireUser(request);
    const body = await parseJson(request, createReqSchema);
    await connectToDatabase();

    if (body.receiverId === auth.userId) {
      throw errors.badRequest('You cannot send a skill-exchange request to yourself.');
    }

    const [senderProfile, receiver, receiverProfile] = await Promise.all([
      UserProfileModel.findOne({ userId: new Types.ObjectId(auth.userId) }).lean(),
      UserModel.findById(body.receiverId).lean(),
      UserProfileModel.findOne({ userId: new Types.ObjectId(body.receiverId) }).lean(),
    ]);

    if (!senderProfile || !senderProfile.isExchangeReady || senderProfile.exchangeEnabled === false) {
      throw new ApiError(
        400,
        'PROFILE_INCOMPLETE',
        'Enable Skill Exchange and complete your Skills Profile before sending an exchange request.',
      );
    }

    if (!receiver) throw errors.notFound('Target user');
    if (!receiverProfile || !receiverProfile.isExchangeReady || receiverProfile.exchangeEnabled === false) {
      throw new ApiError(
        400,
        'RECEIVER_NOT_OPTED_IN',
        'This user has not opted into Skill Exchange or completed their skill exchange profile.',
      );
    }

    const dup = await SkillExchangeRequestModel.findOne({
      senderId: new Types.ObjectId(auth.userId),
      receiverId: new Types.ObjectId(body.receiverId),
      status: 'pending',
    }).lean();
    if (dup) {
      throw errors.conflict('You already have a pending skill-exchange request with this user.');
    }

    const reqDoc = await SkillExchangeRequestModel.create({
      senderId: new Types.ObjectId(auth.userId),
      receiverId: new Types.ObjectId(body.receiverId),
      teachSkill: body.teachSkill,
      learnSkill: body.learnSkill,
      format: body.format,
      proposedAvailability: body.proposedAvailability,
      message: body.message,
      status: 'pending',
    });

    await notifyUsers([body.receiverId], {
      type: 'swap_request',
      title: `Skill-exchange request from ${auth.user.name}`,
      body: `Offers ${body.teachSkill} ↔ wants ${body.learnSkill}`,
      href: '/skills',
    });

    return ok({ id: String(reqDoc._id), status: reqDoc.status }, undefined, 201);
  });
}
