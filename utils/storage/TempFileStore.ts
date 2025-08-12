import crypto from 'crypto';

type StoredFile = {
  id: string;
  token: string;
  contentType: string;
  filename: string;
  buffer: Buffer;
  expiresAt: number; // epoch ms
};

class TempFileStore {
  private static instance: TempFileStore;
  private files: Map<string, StoredFile> = new Map();
  private constructor() {}
  static getInstance(): TempFileStore {
    if (!TempFileStore.instance) TempFileStore.instance = new TempFileStore();
    return TempFileStore.instance;
  }

  public save(buffer: Buffer, contentType: string, filename: string, ttlMs: number = 10 * 60 * 1000) {
    const id = crypto.randomUUID();
    const token = crypto.randomBytes(16).toString('hex');
    const expiresAt = Date.now() + ttlMs;
    const file: StoredFile = { id, token, contentType, filename, buffer, expiresAt };
    this.files.set(id, file);
    return { id, token, expiresAt };
  }

  public get(id: string, token: string): StoredFile | null {
    const f = this.files.get(id);
    if (!f) return null;
    if (f.token !== token) return null;
    if (Date.now() > f.expiresAt) {
      this.files.delete(id);
      return null;
    }
    return f;
  }
}

export const tempFileStore = TempFileStore.getInstance();


