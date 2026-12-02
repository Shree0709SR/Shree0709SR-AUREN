import type { NextRequest } from 'next/server';
import bcrypt from 'bcryptjs';
import { connectToDatabase } from '@/server/db/connection';
import { errors, handleRoute, ok } from '@/server/http';
import UserModel from '@/server/models/User';
import { authUserDTO } from '@/server/serialize';
import { createSession } from '@/server/auth/session';
import { parseJson, registerSchema } from '@/server/validation';

export const dynamic = 'force-dynamic';

export async function POST(request: NextRequest) {
  return handleRoute(async () => {
    const body = await parseJson(request, registerSchema);
    await connectToDatabase();
    const existing = await UserModel.findOne({ email: body.email }).lean();
    if (existing) throw errors.conflict('An account with that email already exists.');
    const normalizedPhone = body.phone?.trim() ? body.phone.trim() : undefined;
    if (normalizedPhone) {
      const phoneExists = await UserModel.findOne({ phone: normalizedPhone }).lean();
      if (phoneExists) throw errors.conflict('An account with that mobile number already exists.');
    }
    const passwordHash = await bcrypt.hash(body.password, 12);
    const user = await UserModel.create({
      name: body.name,
      email: body.email,
      ...(normalizedPhone ? { phone: normalizedPhone } : {}),
      passwordHash,
      role: body.role,
      intent: body.intent,
      onboardingComplete: body.onboardingComplete ?? false,
    });
    const response = ok({ user: authUserDTO(user.toObject()) }, undefined, 201);
    return createSession(response, String(user._id));
  });
}
