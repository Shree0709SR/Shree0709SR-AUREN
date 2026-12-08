import { randomUUID } from 'node:crypto';
import path from 'node:path';
import { connectToDatabase } from '@/server/db/connection';
import { ApiError } from '@/server/http';
import MediaAssetModel from '@/server/models/MediaAsset';

export interface StoredFile {
  storageKey: string;
  storedName: string;
  size: number;
  mimeType: string;
  originalName: string;
}

export interface StorageProvider {
  save(file: File): Promise<StoredFile>;
  read(storageKey: string): Promise<Buffer>;
  remove(storageKey: string): Promise<void>;
}

/**
 * Persistent MongoDB-backed storage provider (free-tier compatible, survives serverless cold starts & redeploys).
 * Max single-document BSON limit is 16 MB; we cap uploads at 12 MB cleanly.
 */
class MongoMediaStorageProvider implements StorageProvider {
  private validateKey(storageKey: string): string {
    if (!/^[a-f\d-]+(\.[a-z0-9]{1,10})?$/i.test(storageKey)) {
      throw new ApiError(400, 'BAD_REQUEST', 'Invalid file key.');
    }
    return storageKey;
  }

  async save(file: File): Promise<StoredFile> {
    const maxBytes = Math.min(
      Number(process.env.MAX_UPLOAD_BYTES || '12582912') || 12582912,
      12 * 1024 * 1024
    );
    if (file.size > maxBytes) {
      throw new ApiError(
        400,
        'FILE_TOO_LARGE',
        `Files must be smaller than ${Math.round(maxBytes / 1048576)} MB.`
      );
    }

    const originalName = path.basename(file.name || 'file').slice(0, 240);
    const rawExt = path.extname(originalName).toLowerCase().replace(/[^.a-z0-9]/g, '');
    const ext = /^\.[a-z0-9]{1,10}$/.test(rawExt) ? rawExt : '';
    const storedName = `${randomUUID()}${ext}`;
    const bytes = Buffer.from(await file.arrayBuffer());
    const mimeType = file.type || 'application/octet-stream';

    await connectToDatabase();
    await MediaAssetModel.create({
      storageKey: storedName,
      originalName,
      mimeType,
      size: bytes.length,
      data: bytes,
    });

    return {
      storageKey: storedName,
      storedName,
      size: bytes.length,
      mimeType,
      originalName,
    };
  }

  async read(storageKey: string): Promise<Buffer> {
    const key = this.validateKey(storageKey);
    await connectToDatabase();
    const doc = await MediaAssetModel.findOne({ storageKey: key }).select('data').lean();
    if (!doc || !doc.data) {
      throw new ApiError(404, 'NOT_FOUND', 'Media not found.');
    }
    return Buffer.isBuffer(doc.data) ? doc.data : Buffer.from((doc.data as { buffer: ArrayBuffer }).buffer ?? doc.data);
  }

  async remove(storageKey: string): Promise<void> {
    const key = this.validateKey(storageKey);
    await connectToDatabase();
    await MediaAssetModel.deleteOne({ storageKey: key }).catch(() => undefined);
  }
}

export const storage: StorageProvider = new MongoMediaStorageProvider();
