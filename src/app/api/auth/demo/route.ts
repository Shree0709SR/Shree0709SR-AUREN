import type { NextRequest } from 'next/server';
import { rateLimit } from '@/server/auth/rateLimit';
import { createSession } from '@/server/auth/session';
import { connectToDatabase } from '@/server/db/connection';
import { errors, handleRoute, ok } from '@/server/http';
import UserModel from '@/server/models/User';
import { authUserDTO } from '@/server/serialize';
import { parseJson, demoLoginSchema } from '@/server/validation';

export const dynamic = 'force-dynamic';

const demoEmails: Record<string, string[]> = {
  personal: [process.env.DEMO_USER_EMAIL || 'presenter@auren.demo', 'arjun@demo.hunar.in'],
  educator: ['priya@auren.demo', 'priya@demo.hunar.in'],
  company_admin: ['rahul@auren.demo', 'rahul@agritech.demo.hunar.in'],
  advertiser: ['innovations@auren.demo', 'sunita@edutech.demo.hunar.in'],
};

export async function POST(request: NextRequest) {
  return handleRoute(async () => {
    const { role } = await parseJson(request, demoLoginSchema);
    rateLimit(`demo:${request.headers.get('x-forwarded-for') ?? 'local'}`, 30, 60 * 1000);
    await connectToDatabase();
    const candidates = demoEmails[role] ?? [];
    const user = await UserModel.findOne({ email: { $in: candidates } }).sort({ isDemo: -1 });
    if (!user) throw errors.notFound('Demo account not found. Run `npm run seed:demo` first.');
    const response = ok({ user: authUserDTO(user.toObject()) });
    return createSession(response, String(user._id));
  });
}
