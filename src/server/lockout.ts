import { sql } from "kysely";

import { currentDatabase } from "./current-database.ts";
import { fingerprint } from "./fingerprint.ts";
import type { Tables } from "./tables.ts";

type Kind = Tables["password_tries"]["kind"];
type Count = { kind: Kind; person: string; max: number; now: number };

export const PASSWORD_LINK_SECONDS = 60 * 60;
const COUNTS_LAST_MS: Record<Kind, number> = { password: 15 * 60_000, email: PASSWORD_LINK_SECONDS * 1000 };
const MAX_TRIES = 10;

export async function startPasswordTry(email: string, now = Date.now()): Promise<boolean> {
  return countOne({ kind: "password", person: fingerprint(email), max: MAX_TRIES, now });
}

export async function forgetPasswordTries(email: string): Promise<void> {
  await currentDatabase()
    .deleteFrom("password_tries")
    .where("person", "=", fingerprint(email))
    .where("kind", "=", "password")
    .execute();
}

export async function forgetOldTries(now = Date.now()): Promise<void> {
  await forgetOldTriesOf("password", now);
  await forgetOldTriesOf("email", now);
}

export async function startEmail(address: string, max: number, now = Date.now()): Promise<boolean> {
  return countOne({ kind: "email", person: fingerprint(address), max, now });
}

export async function takeBackPasswordTry(email: string): Promise<void> {
  await takeBack("password", email);
}

export async function takeBackEmail(address: string): Promise<void> {
  await takeBack("email", address);
}

export async function forgetCounts(email: string): Promise<void> {
  await currentDatabase().deleteFrom("password_tries").where("person", "=", fingerprint(email)).execute();
}

async function takeBack(kind: Kind, email: string): Promise<void> {
  await currentDatabase()
    .updateTable("password_tries")
    .set({ count: sql`count - 1` })
    .where("person", "=", fingerprint(email))
    .where("kind", "=", kind)
    .where("count", ">", 0)
    .execute();
}

async function forgetOldTriesOf(kind: Kind, now: number): Promise<void> {
  await currentDatabase()
    .deleteFrom("password_tries")
    .where("kind", "=", kind)
    .where("since", "<=", new Date(now - COUNTS_LAST_MS[kind]))
    .execute();
}

async function countOne({ kind, person, max, now }: Count): Promise<boolean> {
  await forgetOldTriesOf(kind, now);
  const counted = await currentDatabase()
    .insertInto("password_tries")
    .values({ kind, person, count: 1, since: new Date(now) })
    .onConflict((conflict) =>
      conflict
        .columns(["person", "kind"])
        .doUpdateSet({ count: sql`password_tries.count + 1`, since: (eb) => eb.ref("excluded.since") })
        .where("password_tries.count", "<", max),
    )
    .returning("count")
    .executeTakeFirst();
  return counted !== undefined;
}
