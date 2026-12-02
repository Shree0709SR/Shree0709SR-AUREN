import type { NextRequest } from 'next/server';
import bcrypt from 'bcryptjs';
import { validateMobileNumber } from '@/lib/phone';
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

    let normalizedPhone: string | undefined;
    let resolvedCountryCode = body.countryCode;

    if (body.phone && body.phone.trim()) {
      const check = validateMobileNumber(body.phone, body.countryCode);
      if (!check.valid || !check.e164) {
        throw errors.badRequest(check.error || 'Enter a valid mobile number.');
      }
      normalizedPhone = check.e164;
      resolvedCountryCode = check.countryCode as typeof body.countryCode;

      const phoneExists = await UserModel.findOne({ phone: normalizedPhone }).lean();
      if (phoneExists) {
        throw errors.conflict('An account with that mobile number already exists.');
      }
    }

    const passwordHash = await bcrypt.hash(body.password, 12);
    const user = await UserModel.create({
      name: body.name,
      email: body.email,
      ...(normalizedPhone ? { phone: normalizedPhone, phoneCountryCode: resolvedCountryCode } : {}),
      emailVerified: false,
      phoneVerified: false,
      passwordHash,
      role: body.role,
      intent: body.intent,
      onboardingComplete: body.onboardingComplete ?? false,
    });
    const response = ok({ user: authUserDTO(user.toObject()) }, undefined, 201);
    return createSession(response, String(user._id));
  });
}
