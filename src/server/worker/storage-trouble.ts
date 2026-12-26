import { checkStorage, StorageError } from "../storage.ts";

let isInTrouble = false;

export function noteStorageTrouble(error: unknown): void {
  isInTrouble ||= error instanceof StorageError;
}

export async function waitForStorage(): Promise<void> {
  if (isInTrouble) {
    await checkStorage();
    isInTrouble = false;
  }
}
