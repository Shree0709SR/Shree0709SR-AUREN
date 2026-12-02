import bcrypt from 'bcryptjs';
import type { NextRequest } from 'next/server';
import { rateLimit } from '@/server/auth/rateLimit';
import { hashToken } from '@/server/auth/session';
import { connectToDatabase } from '@/server/db/connection';
import { errors, handleRoute, ok } from '@/server/http';
import AuthTokenModel from '@/server/models/AuthToken';
import UserModel from '@/server/models/User';
import { parseJson, resetPasswordSchema } from '@/server/validation';

export const dynamic = 'force-dynamic';

export async function POST(request: NextRequest) {
  return handleRoute(async () => {
    const body = await parseJson(request, resetPasswordSchema);
    const forwarded = request.headers.get('x-forwarded-for') ?? 'local';
    rateLimit(`reset-pwd:${forwarded}`, 10, 15 * 60 * 1000);

    await connectToDatabase();
    const tokenDoc = await AuthTokenModel.findOne({
      type: 'password_reset',
      tokenHash: hashToken(body.token),
      usedAt: { $exists: false },
      expiresAt: { $gt: new Date() },
    });

    if (!tokenDoc) {
      throw errors.badRequest('This password reset link is invalid or has expired.');
    }

    const passwordHash = await bcrypt.hash(body.password, 12);
    await UserModel.updateOne({ _id: tokenDoc.userId }, { $set: { passwordHash } });

    tokenDoc.usedAt = new Date();
    await tokenDoc.save();

    return ok({
      reset: true,
      message: 'Your password has been updated. You can now log in with your new password.',
    });
  });
}
