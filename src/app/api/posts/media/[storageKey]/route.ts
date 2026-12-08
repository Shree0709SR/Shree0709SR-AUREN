import type { NextRequest } from 'next/server';
import { NextResponse } from 'next/server';
import { errors, handleRoute } from '@/server/http';
import { storage } from '@/server/storage';

export const dynamic = 'force-dynamic';

type Params = { params: Promise<{ storageKey: string }> };

export async function GET(_request: NextRequest, { params }: Params) {
  return handleRoute(async () => {
    const { storageKey } = await params;
    let bytes: Buffer;
    try {
      bytes = await storage.read(storageKey);
    } catch {
      throw errors.notFound('Media');
    }
    const ext = storageKey.split('.').pop()?.toLowerCase();
    const mime =
      ext === 'png'
        ? 'image/png'
        : ext === 'webp'
          ? 'image/webp'
          : ext === 'gif'
            ? 'image/gif'
            : ext === 'mp4'
              ? 'video/mp4'
              : ext === 'webm'
                ? 'video/webm'
                : 'image/jpeg';
    return new NextResponse(new Uint8Array(bytes), {
      status: 200,
      headers: {
        'Content-Type': mime,
        'Content-Length': String(bytes.byteLength),
        'Cache-Control': 'public, max-age=31536000, immutable',
      },
    });
  });
}
