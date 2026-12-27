import { randomUUID } from "node:crypto";

import { ask } from "../try-compose/ask.ts";
import type { Visitor } from "../try-compose/ask.ts";
import { becomeFirstAdmin } from "../try-compose/first-admin.ts";
import { homeOf, read, upload } from "../try-compose/readings.ts";
import type { Times } from "../try-compose/readings.ts";
import { signIn } from "../try-compose/sign-in.ts";

export type Arrival = Times & { uploadedMs: number };

const LONGEST_MS = 60 * 60_000;

export async function letEveryoneIn(people: number): Promise<Visitor[]> {
  const headers = await becomeFirstAdmin();
  await ask("/api/admin/new-accounts", { method: "PUT", headers, body: JSON.stringify({ newAccounts: "open" }) });
  return inTurn(people, async (person) => signIn(`person-${person}@example.com`, `10.0.1.${person}`));
}

export async function readHome(visitor: Visitor, photo: Buffer<ArrayBuffer>): Promise<Arrival> {
  const startedAt = performance.now();
  const picture = await upload(visitor, photo);
  const uploadedMs = performance.now() - startedAt;
  return { uploadedMs, ...(await read(visitor, homeOf(picture), LONGEST_MS)) };
}

export async function search(visitor: Visitor, files: Buffer<ArrayBuffer>[]): Promise<Arrival> {
  const startedAt = performance.now();
  const pages = await Promise.all(files.map(async (file) => upload(visitor, file)));
  const uploadedMs = performance.now() - startedAt;
  return { uploadedMs, ...(await read(visitor, { kind: "search", id: randomUUID(), pages }, LONGEST_MS)) };
}

export async function inTurn<Result>(count: number, make: (index: number) => Promise<Result>): Promise<Result[]> {
  return Array.fromAsync({ length: count }, async (_, index) => make(index));
}
