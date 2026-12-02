import type { NextRequest } from 'next/server';
import { requireUser } from '@/server/auth/session';
import { connectToDatabase } from '@/server/db/connection';
import { errors, handleRoute, ok } from '@/server/http';
import UserModel from '@/server/models/User';
import { authUserDTO } from '@/server/serialize';
import { storage } from '@/server/storage';

export const dynamic = 'force-dynamic';

const ALLOWED_AVATAR_TYPES = new Set(['image/jpeg', 'image/jpg', 'image/png', 'image/webp']);
const MAX_AVATAR_BYTES = 5 * 1024 * 1024; // 5MB

export async function POST(request: NextRequest) {
  return handleRoute(async () => {
    const auth = await requireUser(request);
    await connectToDatabase();

    const formData = await request.formData();
    const file = formData.get('avatar');
    if (!(file instanceof File) || file.size === 0) {
      throw errors.badRequest('Select an image file (JPG, PNG, or WebP) to upload.');
    }
    if (!ALLOWED_AVATAR_TYPES.has(file.type)) {
      throw errors.badRequest('Unsupported file format. Please upload a JPG, JPEG, PNG, or WebP image.');
    }
    if (file.size > MAX_AVATAR_BYTES) {
      throw errors.badRequest('Profile picture must be 5 MB or smaller.');
    }

    const stored = await storage.save(file);
    const avatarUrl = `/api/posts/media/${stored.storageKey}`;

    const updated = await UserModel.findByIdAndUpdate(
      auth.userId,
      { $set: { avatar: avatarUrl } },
      { returnDocument: 'after' }
    ).lean();

    if (!updated) throw errors.notFound('User');
    return ok({ avatar: avatarUrl, user: authUserDTO(updated) });
  });
}

export async function DELETE(request: NextRequest) {
  return handleRoute(async () => {
    const auth = await requireUser(request);
    await connectToDatabase();

    const existing = await UserModel.findById(auth.userId).select('avatar').lean();
    if (existing?.avatar && existing.avatar.startsWith('/api/posts/media/')) {
      const key = existing.avatar.replace('/api/posts/media/', '');
      await storage.remove(key).catch(() => {});
    }

    const updated = await UserModel.findByIdAndUpdate(
      auth.userId,
      { $unset: { avatar: '' } },
      { returnDocument: 'after' }
    ).lean();

    if (!updated) throw errors.notFound('User');
    return ok({ avatar: null, user: authUserDTO(updated) });
  });
}
