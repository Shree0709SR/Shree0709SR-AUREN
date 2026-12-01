import type { NextRequest } from 'next/server';
import { getAuthContext } from '@/server/auth/session';
import { handleRoute, ok } from '@/server/http';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  return handleRoute(async () => {
    const auth = await getAuthContext(request);
    return ok({ user: auth ? auth.user : null });
  });
}
