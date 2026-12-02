import type { NextRequest } from 'next/server';
import { Types } from 'mongoose';
import { hashToken, requireUser, tokensMatch } from '@/server/auth/session';
import { connectToDatabase } from '@/server/db/connection';
import { errors, handleRoute, ok } from '@/server/http';
import AuthTokenModel from '@/server/models/AuthToken';
import UserModel from '@/server/models/User';
import { authUserDTO } from '@/server/serialize';
import { parseJson, verifyContactConfirmSchema } from '@/server/validation';

export const dynamic = 'force-dynamic';

export async function POST(request: NextRequest) {
  return handleRoute(async () => {
    const auth = await requireUser(request);
    const body = await parseJson(request, verifyContactConfirmSchema);
    await connectToDatabase();

    const type = body.channel === 'email' ? 'email_otp' : 'sms_otp';
    const userObjId = new Types.ObjectId(auth.userId);
    const tokenDoc = await AuthTokenModel.findOne({
      userId: userObjId,
      type,
      usedAt: { $exists: false },
      expiresAt: { $gt: new Date() },
    }).sort({ createdAt: -1 });

    if (!tokenDoc) {
      throw errors.badRequest('Verification code expired or not requested. Please request a new code.');
    }
    if (tokenDoc.attempts >= 5) {
      throw errors.tooMany('Too many invalid verification attempts. Request a new code.');
    }

    if (!tokensMatch(hashToken(body.otp.trim()), tokenDoc.tokenHash)) {
      tokenDoc.attempts += 1;
      await tokenDoc.save();
      throw errors.badRequest('Incorrect verification code. Please check and try again.');
    }

    tokenDoc.usedAt = new Date();
    await tokenDoc.save();

    const updateFields: Record<string, boolean> =
      body.channel === 'email'
        ? { emailVerified: true, isVerified: true }
        : { phoneVerified: true, isVerified: true };

    const updated = await UserModel.findByIdAndUpdate(
      userObjId,
      { $set: updateFields },
      { returnDocument: 'after' }
    ).lean();

    return ok({
      verified: true,
      channel: body.channel,
      user: authUserDTO(updated!),
    });
  });
}
