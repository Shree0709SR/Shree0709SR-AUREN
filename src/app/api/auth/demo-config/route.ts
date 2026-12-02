import { handleRoute, ok } from '@/server/http';

export const dynamic = 'force-dynamic';

export async function GET() {
  return handleRoute(async () => {
    const demoMode = process.env.DEMO_MODE === 'true';
    const presenterEmail = process.env.DEMO_USER_EMAIL || 'presenter@auren.demo';
    const googleEnabled = Boolean(
      process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET
    );
    return ok({
      demoMode,
      presenterEmail: demoMode ? presenterEmail : undefined,
      googleEnabled,
    });
  });
}
