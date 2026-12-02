import crypto from 'crypto';
import type { NextRequest } from 'next/server';
import { Types } from 'mongoose';
import { sendEmailMessage, sendSmsOtp } from '@/server/auth/mailer';
import { rateLimit } from '@/server/auth/rateLimit';
import { hashToken, requireUser } from '@/server/auth/session';
import { connectToDatabase } from '@/server/db/connection';
import { ApiError, errors, handleRoute, ok } from '@/server/http';
import AuthTokenModel from '@/server/models/AuthToken';
import { parseJson, verifyContactSendSchema } from '@/server/validation';

export const dynamic = 'force-dynamic';

const COOLDOWN_SECONDS = 60;

export async function POST(request: NextRequest) {
  return handleRoute(async () => {
    const auth = await requireUser(request);
    const body = await parseJson(request, verifyContactSendSchema);
    rateLimit(`verify-send:${auth.userId}:${body.channel}`, 5, 15 * 60 * 1000);

    await connectToDatabase();
    if (body.channel === 'sms' && !auth.user.phone) {
      throw errors.badRequest('Add a valid mobile number to your profile before verifying via SMS.');
    }

    const type = body.channel === 'email' ? 'email_otp' : 'sms_otp';
    const target = body.channel === 'email' ? auth.user.email : auth.user.phone!;
    const userObjId = new Types.ObjectId(auth.userId);

    const latest = await AuthTokenModel.findOne({
      userId: userObjId,
      type,
      usedAt: { $exists: false },
    })
      .sort({ createdAt: -1 })
      .lean();

    if (latest) {
      const elapsedSec = Math.floor((Date.now() - new Date(latest.createdAt).getTime()) / 1000);
      if (elapsedSec < COOLDOWN_SECONDS) {
        throw errors.tooMany(`Wait ${COOLDOWN_SECONDS - elapsedSec}s before resending.`);
      }
    }

    const otp = String(crypto.randomInt(100000, 999999));
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000);

    await AuthTokenModel.deleteMany({ userId: userObjId, type, usedAt: { $exists: false } });
    await AuthTokenModel.create({
      userId: userObjId,
      type,
      channelTarget: target,
      tokenHash: hashToken(otp),
      attempts: 0,
      expiresAt,
    });

    const delivery =
      body.channel === 'email'
        ? await sendEmailMessage({
            to: target,
            subject: 'Verify your Growly email address',
            text: `Your Growly email verification code is ${otp}. Valid for 10 minutes.`,
            html: `<p>Your Growly email verification code is <strong>${otp}</strong>. Valid for 10 minutes.</p>`,
          })
        : await sendSmsOtp({ to: target, otp });

    if (!delivery.delivered) {
      throw new ApiError(503, 'PROVIDER_NOT_CONFIGURED', delivery.error || 'Verification provider not configured.');
    }

    return ok({
      sent: true,
      channel: body.channel,
      cooldownSeconds: COOLDOWN_SECONDS,
      message: `Verification code sent via ${body.channel === 'email' ? 'email' : 'SMS'}.`,
    });
  });
}
