import type { NextRequest } from 'next/server';
import { requireUser } from '@/server/auth/session';
import { errors, handleRoute, ok } from '@/server/http';
import { storage } from '@/server/storage';

export const dynamic = 'force-dynamic';

const ALLOWED_TYPES = new Set([
  'video/mp4',
  'video/webm',
  'video/quicktime',
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
]);

export async function POST(request: NextRequest) {
  return handleRoute(async () => {
    await requireUser(request);
    const formData = await request.formData();
    const file = formData.get('file');
    if (!(file instanceof File) || file.size === 0) {
      throw errors.badRequest('Select a video or image file to upload.');
    }
    if (!ALLOWED_TYPES.has(file.type)) {
      throw errors.badRequest(`Unsupported file type (${file.type}). Allowed: MP4, WebM, MOV, JPG, PNG, WebP.`);
    }

    const stored = await storage.save(file);
    return ok(
      {
        storageKey: stored.storageKey,
        url: `/api/posts/media/${stored.storageKey}`,
        mimeType: stored.mimeType,
        size: stored.size,
        name: stored.originalName,
      },
      undefined,
      201
    );
  });
}
