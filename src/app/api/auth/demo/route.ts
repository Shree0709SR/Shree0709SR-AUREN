import type { NextRequest } from 'next/server';
import { rateLimit } from '@/server/auth/rateLimit';
import { createSession } from '@/server/auth/session';
import { connectToDatabase } from '@/server/db/connection';
import { errors, handleRoute, ok } from '@/server/http';
import UserModel from '@/server/models/User';
import { authUserDTO } from '@/server/serialize';
import { parseJson, demoLoginSchema } from '@/server/validation';

export const dynamic = 'force-dynamic';

const demoEmails: Record<string, string> = {
  personal: 'arjun@demo.hunar.in',
  educator: 'priya@demo.hunar.in',
  company_admin: 'rahul@agritech.demo.hunar.in',
  advertiser: 'sunita@edutech.demo.hunar.in',
};

export async function POST(request: NextRequest) {
  return handleRoute(async () => {
    const { role } = await parseJson(request, demoLoginSchema);
    rateLimit(`demo:${request.headers.get('x-forwarded-for') ?? 'local'}`, 30, 60 * 1000);
    await connectToDatabase();
    const user = await UserModel.findOne({ email: demoEmails[role] });
    if (!user) throw errors.notFound('Demo account. Run `npm run seed` first.');
    const response = ok({ user: authUserDTO(user.toObject()) });
    return createSession(response, String(user._id));
  });
}
