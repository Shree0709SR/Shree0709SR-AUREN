import crypto from 'crypto';
import type { NextRequest } from 'next/server';
import { sendEmailMessage } from '@/server/auth/mailer';
import { rateLimit } from '@/server/auth/rateLimit';
import { hashToken } from '@/server/auth/session';
import { connectToDatabase } from '@/server/db/connection';
import { ApiError, errors, handleRoute, ok } from '@/server/http';
import AuthTokenModel from '@/server/models/AuthToken';
import UserModel from '@/server/models/User';
import { forgotPasswordSchema, parseJson } from '@/server/validation';

export const dynamic = 'force-dynamic';

export async function POST(request: NextRequest) {
  return handleRoute(async () => {
    const body = await parseJson(request, forgotPasswordSchema);
    const forwarded = request.headers.get('x-forwarded-for') ?? 'local';
    rateLimit(`forgot-pwd:${forwarded}:${body.email}`, 5, 15 * 60 * 1000);

    await connectToDatabase();
    const user = await UserModel.findOne({ email: body.email }).lean();
    if (!user) {
      throw errors.notFound('No registered account found with that email address.');
    }

    const rawToken = crypto.randomBytes(32).toString('hex');
    const expiresAt = new Date(Date.now() + 30 * 60 * 1000);

    await AuthTokenModel.deleteMany({
      userId: user._id,
      type: 'password_reset',
      usedAt: { $exists: false },
    });

    await AuthTokenModel.create({
      userId: user._id,
      type: 'password_reset',
      channelTarget: user.email,
      tokenHash: hashToken(rawToken),
      attempts: 0,
      expiresAt,
    });

    const baseUrl = process.env.NEXT_PUBLIC_APP_URL || request.nextUrl.origin;
    const resetLink = `${baseUrl.replace(/\/$/, '')}/auth/reset-password?token=${encodeURIComponent(rawToken)}`;

    const delivery = await sendEmailMessage({
      to: user.email,
      subject: 'Reset your AUREN password',
      text: `Reset your AUREN password using this link (valid for 30 minutes): ${resetLink}`,
      html: `<p>Click the link below to reset your AUREN password (valid for 30 minutes):</p><p><a href="${resetLink}">${resetLink}</a></p>`,
      demoLink: resetLink,
    });

    if (!delivery.delivered) {
      throw new ApiError(503, 'SERVICE_UNAVAILABLE', delivery.error || 'Email service is not configured.');
    }

    return ok({
      sent: true,
      mode: delivery.mode,
      ...(delivery.demoLink ? { demoLink: delivery.demoLink } : {}),
      message:
        delivery.mode === 'demo_local'
          ? 'Demo mode active: Password reset link generated locally.'
          : 'Password reset instructions have been sent to your registered email.',
    });
  });
}
