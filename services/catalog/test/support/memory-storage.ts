import type { ImageStorage, PrivateStorage } from "../../src/storage.ts";

export class MemoryStorage implements ImageStorage, PrivateStorage {
  readonly objects = new Map<string, { body: Buffer; contentType: string }>();
  readonly drafts = new Map<string, Buffer>();

  async put(key: string, body: Buffer, contentType: string): Promise<void> {
    await Promise.resolve(this.objects.set(key, { body, contentType }));
  }

  async getPrivate(key: string): Promise<Buffer | null> {
    await Promise.resolve();
    return this.drafts.get(key) ?? null;
  }

  async putPrivate(key: string, body: Buffer): Promise<void> {
    await Promise.resolve(this.drafts.set(key, body));
  }
}
