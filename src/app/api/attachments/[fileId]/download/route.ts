import type { NextRequest } from 'next/server';
import { NextResponse } from 'next/server';
import { Types } from 'mongoose';
import { requireWorkspaceAccess } from '@/server/rbac';
import { connectToDatabase } from '@/server/db/connection';
import { errors, handleRoute } from '@/server/http';
import FileAttachmentModel from '@/server/models/FileAttachment';
import { storage } from '@/server/storage';

export const dynamic = 'force-dynamic';

type Params = { params: Promise<{ fileId: string }> };

export async function GET(request: NextRequest, { params }: Params) {
  return handleRoute(async () => {
    const { fileId } = await params;
    await connectToDatabase();
    if (!Types.ObjectId.isValid(fileId)) throw errors.notFound('File');

    const file = await FileAttachmentModel.findById(fileId).lean();
    if (!file) throw errors.notFound('File');

    await requireWorkspaceAccess(request, String(file.workspaceId));

    let bytes: Buffer;
    try {
      bytes = await storage.read(file.storageKey);
    } catch {
      throw errors.notFound('File content');
    }

    const safeName = file.originalName.replace(/["\r\n]/g, '_');
    return new NextResponse(new Uint8Array(bytes), {
      status: 200,
      headers: {
        'Content-Type': file.mimeType || 'application/octet-stream',
        'Content-Disposition': `attachment; filename="${safeName}"`,
        'Content-Length': String(bytes.byteLength),
        'X-Content-Type-Options': 'nosniff',
      },
    });
  });
}
