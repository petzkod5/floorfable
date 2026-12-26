import { subtle } from "node:crypto";

export async function storedIdentifier(identifier: string): Promise<string> {
  const hash = await subtle.digest("SHA-256", Buffer.from(identifier));
  return Buffer.from(hash).toString("base64url");
}
