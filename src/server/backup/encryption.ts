import { Decrypter, Encrypter, generateIdentity, identityToRecipient } from "age-encryption";
import type { ReadableStreamWithSize } from "age-encryption";

import { requireSetting } from "../env.ts";

const POST_QUANTUM_START = "age1pq1";
const PUBLIC_KEY = /^age1(?:pq1[02-9ac-hj-np-z]{1952}|[02-9ac-hj-np-z]{58})$/u;
const PRIVATE_KEY = /^AGE-SECRET-KEY-(?:PQ-)?1[02-9AC-HJ-NP-Z]{58}$/u;
const POST_QUANTUM_HEADER_BYTES = 1643;
const CLASSIC_HEADER_BYTES = 184;
const CHUNK_BYTES = 65_536;
const CHUNK_SEAL_BYTES = 16;

export async function makeKeys(): Promise<{ publicKey: string; privateKey: string }> {
  const privateKey = await generateIdentity();
  return { publicKey: await identityToRecipient(privateKey), privateKey };
}

export function readPublicKey(): string {
  const key = requireSetting("BACKUP_PUBLIC_KEY");
  if (!PUBLIC_KEY.test(key)) {
    throw new Error("BACKUP_PUBLIC_KEY takes the key that starts with age1.");
  }
  return key;
}

export function readPrivateKey(): string {
  const key = requireSetting("BACKUP_PRIVATE_KEY");
  if (!PRIVATE_KEY.test(key)) {
    throw new Error("BACKUP_PRIVATE_KEY takes the key that starts with AGE-SECRET-KEY-.");
  }
  return key;
}

export async function publicKeyOf(privateKey: string): Promise<string> {
  return identityToRecipient(privateKey);
}

export async function encrypt(content: Uint8Array, publicKey: string): Promise<Uint8Array> {
  return encrypterFor(publicKey).encrypt(content);
}

export async function encryptStream(
  content: ReadableStream<Uint8Array>,
  publicKey: string,
): Promise<ReadableStreamWithSize> {
  return encrypterFor(publicKey).encrypt(content);
}

export async function decrypt(content: Uint8Array, privateKey: string): Promise<Uint8Array> {
  return decrypterFor(privateKey).decrypt(content);
}

export async function decryptStream(
  content: ReadableStream<Uint8Array>,
  privateKey: string,
): Promise<ReadableStream<Uint8Array>> {
  return decrypterFor(privateKey).decrypt(content);
}

export function encryptedSize(size: number, publicKey: string): number {
  const header = publicKey.startsWith(POST_QUANTUM_START) ? POST_QUANTUM_HEADER_BYTES : CLASSIC_HEADER_BYTES;
  return header + size + CHUNK_SEAL_BYTES * Math.max(1, Math.ceil(size / CHUNK_BYTES));
}

function encrypterFor(publicKey: string): Encrypter {
  const encrypter = new Encrypter();
  encrypter.addRecipient(publicKey);
  return encrypter;
}

function decrypterFor(privateKey: string): Decrypter {
  const decrypter = new Decrypter();
  decrypter.addIdentity(privateKey);
  return decrypter;
}
