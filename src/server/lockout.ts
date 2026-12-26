import type { DatabaseSync } from "node:sqlite";

import { db, writeAlone } from "./db.ts";
import { fingerprint } from "./fingerprint.ts";

type Count = { person: string; max: number; now: number };

const TRIES_LAST_MS = 15 * 60_000;
const MAX_TRIES = 10;
export const PASSWORD_LINK_SECONDS = 60 * 60;
const EMAILS_LAST_MS = PASSWORD_LINK_SECONDS * 1000;
const EMAILS_TO = "emails to ";

export async function startPasswordTry(email: string, now = Date.now()): Promise<boolean> {
  return countOne(await db(), { person: fingerprint(email), max: MAX_TRIES, now });
}

export async function forgetPasswordTries(email: string): Promise<void> {
  const database = await db();
  database.prepare("DELETE FROM password_tries WHERE person = ?").run(fingerprint(email));
}

export async function startEmail(address: string, max: number, now = Date.now()): Promise<boolean> {
  return writeAlone((database) => countOne(database, { person: recipient(address), max, now }));
}

export async function takeBackEmail(address: string): Promise<void> {
  await writeAlone((database) =>
    database.prepare("UPDATE password_tries SET count = count - 1 WHERE person = ?").run(recipient(address)),
  );
}

export function forgetCounts(database: DatabaseSync, email: string): void {
  database.prepare("DELETE FROM password_tries WHERE person IN (?, ?)").run(fingerprint(email), recipient(email));
}

function countOne(database: DatabaseSync, { person, max, now }: Count): boolean {
  database
    .prepare("DELETE FROM password_tries WHERE since <= ? AND (since <= ? OR person NOT LIKE ?)")
    .run(now - TRIES_LAST_MS, now - EMAILS_LAST_MS, `${EMAILS_TO}%`);
  const { changes } = database
    .prepare(
      `INSERT INTO password_tries (person, count, since) VALUES (?, 1, ?)
       ON CONFLICT (person) DO UPDATE SET count = count + 1, since = excluded.since WHERE count < ?`,
    )
    .run(person, now, max);
  return changes === 1;
}

function recipient(address: string): string {
  return `${EMAILS_TO}${fingerprint(address)}`;
}
