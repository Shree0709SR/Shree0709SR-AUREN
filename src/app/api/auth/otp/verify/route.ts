import type { NextRequest } from 'next/server';
import { rateLimit } from '@/server/auth/rateLimit';
import { createSession, hashToken, tokensMatch } from '@/server/auth/session';
import { connectToDatabase } from '@/server/db/connection';
import { errors, handleRoute, ok } from '@/server/http';
import AuthTokenModel from '@/server/models/AuthToken';
import UserModel from '@/server/models/User';
import { authUserDTO } from '@/server/serialize';
import { otpVerifySchema, parseJson } from '@/server/validation';

export const dynamic = 'force-dynamic';

export async function POST(request: NextRequest) {
  return handleRoute(async () => {
    const body = await parseJson(request, otpVerifySchema);
    const identifier = body.identifier.trim();
    const isEmail = identifier.includes('@');
    const normalized = isEmail ? identifier.toLowerCase() : identifier.replace(/[\s()-]/g, '');

    const forwarded = request.headers.get('x-forwarded-for') ?? 'local';
    rateLimit(`otp-verify:${forwarded}:${normalized}`, 10, 15 * 60 * 1000);

    await connectToDatabase();
    const user = await UserModel.findOne(isEmail ? { email: normalized } : { phone: normalized });
    if (!user) {
      throw errors.badRequest('Invalid or expired OTP.');
    }

    const tokenDoc = await AuthTokenModel.findOne({
      userId: user._id,
      type: isEmail ? 'email_otp' : 'sms_otp',
      usedAt: { $exists: false },
      expiresAt: { $gt: new Date() },
    }).sort({ createdAt: -1 });

    if (!tokenDoc) {
      throw errors.badRequest('OTP expired or not requested. Please request a new OTP.');
    }

    if (tokenDoc.attempts >= 5) {
      throw errors.tooMany('Too many invalid OTP attempts. Request a new OTP.');
    }

    const incomingHash = hashToken(body.otp.trim());
    if (!tokensMatch(incomingHash, tokenDoc.tokenHash)) {
      tokenDoc.attempts += 1;
      await tokenDoc.save();
      throw errors.badRequest('Invalid OTP. Please check and try again.');
    }

    tokenDoc.usedAt = new Date();
    await tokenDoc.save();

    const response = ok({ user: authUserDTO(user.toObject()) });
    return createSession(response, String(user._id));
  });
}
