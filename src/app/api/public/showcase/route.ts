import { handleRoute, ok } from '@/server/http';

export const dynamic = 'force-dynamic';

/** Public landing endpoint returns strictly promotional platform metadata without internal user activity or private records. */
export async function GET() {
  return handleRoute(async () => {
    return ok({
      featuredEvents: [],
      featuredCourses: [],
    });
  });
}
