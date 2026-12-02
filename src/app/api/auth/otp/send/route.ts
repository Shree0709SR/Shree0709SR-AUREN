import crypto from 'crypto';
import type { NextRequest } from 'next/server';
import { validateMobileNumber } from '@/lib/phone';
import { sendEmailMessage, sendSmsOtp } from '@/server/auth/mailer';
import { rateLimit } from '@/server/auth/rateLimit';
import { hashToken } from '@/server/auth/session';
import { connectToDatabase } from '@/server/db/connection';
import { ApiError, errors, handleRoute, ok } from '@/server/http';
import AuthTokenModel from '@/server/models/AuthToken';
import UserModel from '@/server/models/User';
import { otpSendSchema, parseJson } from '@/server/validation';

export const dynamic = 'force-dynamic';

const COOLDOWN_SECONDS = 60;

export async function POST(request: NextRequest) {
  return handleRoute(async () => {
    const body = await parseJson(request, otpSendSchema);
    const identifier = body.identifier.trim();
    const isEmail = identifier.includes('@');

    let normalized = '';
    if (isEmail) {
      normalized = identifier.toLowerCase();
    } else {
      const check = validateMobileNumber(identifier, 'IN');
      if (!check.valid || !check.e164) {
        throw errors.badRequest(check.error || 'Enter a valid mobile number (+91 XXXXX XXXXX).');
      }
      normalized = check.e164;
    }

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

    const type = isEmail ? 'email_otp' : 'sms_otp';
    const latest = await AuthTokenModel.findOne({
      userId: user._id,
      type,
      usedAt: { $exists: false },
    })
      .sort({ createdAt: -1 })
      .lean();

    if (latest) {
      const elapsedSec = Math.floor((Date.now() - new Date(latest.createdAt).getTime()) / 1000);
      if (elapsedSec < COOLDOWN_SECONDS) {
        throw errors.tooMany(`Please wait ${COOLDOWN_SECONDS - elapsedSec}s before requesting another OTP.`);
      }
    }

    const otp = String(crypto.randomInt(100000, 999999));
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000);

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
          subject: 'Your Growly Login OTP',
          text: `Your Growly login OTP is ${otp}. It expires in 10 minutes.`,
          html: `<p>Your Growly login OTP is <strong>${otp}</strong>.</p><p>It expires in 10 minutes.</p>`,
        })
      : await sendSmsOtp({ to: normalized, otp });

    if (!delivery.delivered) {
      throw new ApiError(503, 'PROVIDER_NOT_CONFIGURED', delivery.error || 'OTP delivery service is not configured.');
    }

    return ok({
      sent: true,
      channel: delivery.channel,
      cooldownSeconds: COOLDOWN_SECONDS,
      message: `OTP sent to your registered ${isEmail ? 'email address' : 'mobile number'}.`,
    });
  });
}
