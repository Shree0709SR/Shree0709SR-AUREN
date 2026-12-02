import { randomUUID } from 'node:crypto';
import { mkdir, readFile, unlink, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { ApiError } from '@/server/http';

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

/** Local filesystem provider. Swap this implementation for S3/Blob storage in production. */
class LocalStorageProvider implements StorageProvider {
  private directory = path.resolve(
    process.env.UPLOAD_DIR || (process.env.VERCEL ? '/tmp/growly-uploads' : './data/uploads')
  );

  private resolveKey(storageKey: string): string {
    // Only generated keys are ever written; reject anything containing separators.
    if (!/^[a-f\d-]+(\.[a-z0-9]{1,10})?$/i.test(storageKey)) {
      throw new ApiError(400, 'BAD_REQUEST', 'Invalid file key.');
    }
    return path.join(this.directory, storageKey);
  }

  async save(file: File): Promise<StoredFile> {
    const maxBytes = Number(process.env.MAX_UPLOAD_BYTES || '10485760') || 10485760;
    if (file.size > maxBytes) {
      throw new ApiError(400, 'FILE_TOO_LARGE', `Files must be smaller than ${Math.round(maxBytes / 1048576)} MB.`);
    }
    const originalName = path.basename(file.name || 'file').slice(0, 240);
    const rawExt = path.extname(originalName).toLowerCase().replace(/[^.a-z0-9]/g, '');
    const ext = /^\.[a-z0-9]{1,10}$/.test(rawExt) ? rawExt : '';
    const storedName = `${randomUUID()}${ext}`;
    await mkdir(this.directory, { recursive: true });
    const bytes = Buffer.from(await file.arrayBuffer());
    await writeFile(this.resolveKey(storedName), bytes);
    return {
      storageKey: storedName,
      storedName,
      size: bytes.length,
      mimeType: file.type || 'application/octet-stream',
      originalName,
    };
  }

  async read(storageKey: string): Promise<Buffer> {
    return readFile(this.resolveKey(storageKey));
  }

  async remove(storageKey: string): Promise<void> {
    await unlink(this.resolveKey(storageKey)).catch(() => undefined);
  }
}

export const storage: StorageProvider = new LocalStorageProvider();
