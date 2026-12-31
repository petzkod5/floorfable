import { createHash } from "node:crypto";
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";

const PUBLIC_FOLDER = "public";
const HASH_LENGTH = 16;

export function publicFingerprint(): string {
  const hash = createHash("sha256");
  for (const file of listFiles(PUBLIC_FOLDER).toSorted()) {
    hash.update(file.split(path.sep).join("/"));
    hash.update(readFileSync(file));
  }
  return hash.digest("hex").slice(0, HASH_LENGTH);
}

export function publicPrefix(fingerprint: string): string {
  return `/_next/static/public/${fingerprint}`;
}

function listFiles(folder: string): string[] {
  const entries = readdirSync(folder, { recursive: true, withFileTypes: true });
  return entries.filter((entry) => entry.isFile()).map((entry) => path.join(entry.parentPath, entry.name));
}
