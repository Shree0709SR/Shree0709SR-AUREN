import crypto from 'crypto';
import type { NextRequest } from 'next/server';
import { sendEmailMessage, sendSmsOtp } from '@/server/auth/mailer';
import { rateLimit } from '@/server/auth/rateLimit';
import { hashToken } from '@/server/auth/session';
import { connectToDatabase } from '@/server/db/connection';
import { ApiError, errors, handleRoute, ok } from '@/server/http';
import AuthTokenModel from '@/server/models/AuthToken';
import UserModel from '@/server/models/User';
import { otpSendSchema, parseJson } from '@/server/validation';

export const dynamic = 'force-dynamic';

export async function POST(request: NextRequest) {
  return handleRoute(async () => {
    const body = await parseJson(request, otpSendSchema);
    const identifier = body.identifier.trim();
    const isEmail = identifier.includes('@');
    const normalized = isEmail ? identifier.toLowerCase() : identifier.replace(/[\s()-]/g, '');

    const forwarded = request.headers.get('x-forwarded-for') ?? 'local';
    rateLimit(`otp-send:${forwarded}:${normalized}`, 5, 15 * 60 * 1000);

    await connectToDatabase();
    const user = await UserModel.findOne(
      isEmail ? { email: normalized } : { phone: normalized }
    ).lean();

    if (!user) {
      throw errors.notFound(
        isEmail
          ? 'No registered account found for that email address.'
          : 'No registered account found for that mobile number.'
      );
    }

    const otp = String(crypto.randomInt(100000, 999999));
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000);
    const type = isEmail ? 'email_otp' : 'sms_otp';

    await AuthTokenModel.deleteMany({
      userId: user._id,
      type,
      usedAt: { $exists: false },
    });

    await AuthTokenModel.create({
      userId: user._id,
      type,
      channelTarget: normalized,
      tokenHash: hashToken(otp),
      attempts: 0,
      expiresAt,
    });

    const delivery = isEmail
      ? await sendEmailMessage({
          to: user.email,
          subject: 'Your AUREN Login OTP',
          text: `Your AUREN login OTP is ${otp}. It expires in 10 minutes.`,
          html: `<p>Your AUREN login OTP is <strong>${otp}</strong>.</p><p>It expires in 10 minutes.</p>`,
          demoCode: otp,
        })
      : await sendSmsOtp({ to: normalized, otp });

    if (!delivery.delivered) {
      throw new ApiError(503, 'SERVICE_UNAVAILABLE', delivery.error || 'OTP delivery service is not configured.');
    }

    return ok({
      sent: true,
      channel: delivery.channel,
      mode: delivery.mode,
      ...(delivery.demoCode ? { demoCode: delivery.demoCode } : {}),
      message:
        delivery.mode === 'demo_local'
          ? `Demo mode active: OTP generated locally for ${isEmail ? 'email' : 'mobile'}.`
          : `OTP sent to your registered ${isEmail ? 'email address' : 'mobile number'}.`,
    });
  });
}
