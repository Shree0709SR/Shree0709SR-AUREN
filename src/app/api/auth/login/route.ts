import type { NextRequest } from 'next/server';
import bcrypt from 'bcryptjs';
import { rateLimit } from '@/server/auth/rateLimit';
import { createSession } from '@/server/auth/session';
import { connectToDatabase } from '@/server/db/connection';
import { errors, handleRoute, ok } from '@/server/http';
import UserModel from '@/server/models/User';
import { authUserDTO } from '@/server/serialize';
import { parseJson, loginSchema } from '@/server/validation';

export const dynamic = 'force-dynamic';

export async function POST(request: NextRequest) {
  return handleRoute(async () => {
    const body = await parseJson(request, loginSchema);
    const forwarded = request.headers.get('x-forwarded-for') ?? 'local';
    rateLimit(`login:${forwarded}:${body.email}`, 10, 15 * 60 * 1000);
    await connectToDatabase();
    const user = await UserModel.findOne({ email: body.email }).select('+passwordHash');
    if (!user || !(await bcrypt.compare(body.password, user.passwordHash))) {
      throw errors.badRequest('Incorrect email or password.');
    }
    const response = ok({ user: authUserDTO(user.toObject()) });
    return createSession(response, String(user._id));
  });
}
