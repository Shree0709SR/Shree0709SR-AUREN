import type { NextRequest } from 'next/server';
import { requireUser } from '@/server/auth/session';
import { connectToDatabase } from '@/server/db/connection';
import { handleRoute, ok } from '@/server/http';
import UserModel from '@/server/models/User';
import { authUserDTO } from '@/server/serialize';
import { parseJson, profileUpdateSchema } from '@/server/validation';

export const dynamic = 'force-dynamic';

export async function PATCH(request: NextRequest) {
  return handleRoute(async () => {
    const auth = await requireUser(request);
    const body = await parseJson(request, profileUpdateSchema);
    await connectToDatabase();
    const updated = await UserModel.findByIdAndUpdate(
      auth.userId,
      { $set: body },
      { new: true, runValidators: true },
    ).lean();
    if (!updated) throw new Error('Signed-in user no longer exists.');
    return ok({ user: authUserDTO(updated) });
  });
}
