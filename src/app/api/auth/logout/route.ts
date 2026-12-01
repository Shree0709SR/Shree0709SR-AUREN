import type { NextRequest } from 'next/server';
import { destroySession } from '@/server/auth/session';
import { handleRoute, ok } from '@/server/http';

export const dynamic = 'force-dynamic';

export async function POST(request: NextRequest) {
  return handleRoute(async () => destroySession(request, ok({ loggedOut: true })));
}
