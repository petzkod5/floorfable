import { decrypt, encrypt, encryptedSize } from "./encryption.ts";

const KEY_BYTES = 36;

export async function sealPicture(key: string, picture: Uint8Array, publicKey: string): Promise<Uint8Array> {
  return encrypt(Buffer.concat([Buffer.from(key), picture]), publicKey);
}

export function sealedSize(size: number, publicKey: string): number {
  return encryptedSize(KEY_BYTES + size, publicKey);
}

export async function openPicture(key: string, sealed: Uint8Array, privateKey: string): Promise<Uint8Array | null> {
  const content = await decryptIfWhole(sealed, privateKey);
  const name = content && Buffer.from(content.subarray(0, KEY_BYTES)).toString();
  return content && name === key ? content.subarray(KEY_BYTES) : null;
}

async function decryptIfWhole(sealed: Uint8Array, privateKey: string): Promise<Uint8Array | null> {
  try {
    return await decrypt(sealed, privateKey);
  } catch {
    return null;
  }
}
