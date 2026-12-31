import type { ImageStorage, PrivateStorage, PublicFolders } from "../../src/storage.ts";

export class MemoryStorage implements ImageStorage, PrivateStorage, PublicFolders {
  readonly objects = new Map<string, { body: Buffer; contentType: string }>();
  readonly drafts = new Map<string, Buffer>();
  private filesLeft = Infinity;

  failAfter(files: number): void {
    this.filesLeft = files;
  }

  async put(key: string, body: Buffer, contentType: string): Promise<void> {
    this.filesLeft -= 1;
    if (this.filesLeft < 0) {
      throw new Error("The bucket can't be reached.");
    }
    await Promise.resolve(this.objects.set(key, { body, contentType }));
  }

  async removeFolder(folder: string): Promise<number> {
    await Promise.resolve();
    const keys = [...this.objects.keys()].filter((key) => key.startsWith(folder));
    return keys.filter((key) => this.objects.delete(key)).length;
  }

  async getPrivate(key: string): Promise<Buffer | null> {
    await Promise.resolve();
    return this.drafts.get(key) ?? this.objects.get(key)?.body ?? null;
  }

  async putPrivate(key: string, body: Buffer): Promise<void> {
    await Promise.resolve(this.drafts.set(key, body));
  }
}
