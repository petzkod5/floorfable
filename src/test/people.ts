import { beforeAll, vi } from "vitest";

import { PUT as changeAdmin } from "../app/api/admin/people/admin/route.ts";
import { PUT as changeBlock } from "../app/api/admin/people/blocked/route.ts";
import { POST as deleteAccount } from "../app/api/admin/people/delete/route.ts";
import { PUT as changeException } from "../app/api/admin/people/exception/route.ts";
import { GET as readHistory } from "../app/api/admin/people/history/route.ts";
import type { Role } from "../lib/access-rules.ts";
import { currentUser } from "../server/auth.ts";
import { db } from "../server/db.ts";
import { fingerprint } from "../server/fingerprint.ts";
import { newUser } from "./accounts.ts";
import { follow } from "./mailbox.ts";
import { slowBody } from "./slow-body.ts";

export type Visitor = { cookie: string };
type SlowBlock = { blocking: Promise<Response>; reading: Promise<null>; arrive: () => void };

export const BOSS = "boss@example.com";
export const OTHER_BOSS = "other-boss@example.com";
const ADDRESS = "http://localhost/api/admin/people";
export const boss: Visitor = { cookie: "" };

export function offerPeople(): void {
  beforeAll(async () => {
    vi.stubEnv("ADMIN_EMAILS", `${BOSS}, ${OTHER_BOSS}`);
    Object.assign(boss, await newUser(BOSS));
  });
}

export async function idOf(email: string): Promise<string> {
  const database = await db();
  return String(database.prepare("SELECT id FROM users WHERE email = ?").get(email)?.["id"]);
}

export async function setAdmin(id: string, isAdmin: boolean, headers = boss): Promise<Response> {
  return changeAdmin(new Request(ADDRESS, { method: "PUT", headers, body: JSON.stringify({ id, isAdmin }) }));
}

export async function setException(id: string, isException: boolean, headers = boss): Promise<Response> {
  return changeException(new Request(ADDRESS, { method: "PUT", headers, body: JSON.stringify({ id, isException }) }));
}

export async function newAdmin(email: string): Promise<Visitor> {
  const visitor = await newUser(email);
  await setAdmin(await idOf(email), true);
  return visitor;
}

export async function setBlocked(id: string, isBlocked: boolean, headers = boss): Promise<Response> {
  return changeBlock(new Request(ADDRESS, { method: "PUT", headers, body: JSON.stringify({ id, isBlocked }) }));
}

export function blockSlowly(id: string, headers: Visitor): SlowBlock {
  const { body, reading, arrive } = slowBody(JSON.stringify({ id, isBlocked: true }));
  const init = { method: "PUT", headers, body, duplex: "half" };
  const blocking = changeBlock(new Request(ADDRESS, init));
  return { blocking, reading, arrive };
}

export async function remove(id: string, typedEmail: string, headers = boss): Promise<Response> {
  return deleteAccount(new Request(ADDRESS, { method: "POST", headers, body: JSON.stringify({ id, typedEmail }) }));
}

export async function tryEverything(email: string, visitor = boss): Promise<number[]> {
  const id = await idOf(email);
  const history = await readHistory(new Request(`${ADDRESS}/history?id=${id}`, { headers: visitor }));
  const promoted = await setAdmin(id, true, visitor);
  const spared = await setException(id, true, visitor);
  const blocked = await setBlocked(id, true, visitor);
  const deleted = await remove(id, email, visitor);
  return [history, promoted, spared, blocked, deleted].map(({ status }) => status);
}

export async function isSignedIn({ cookie }: Visitor): Promise<boolean[]> {
  const session = await follow("http://localhost/api/auth/get-session", cookie);
  const user = await currentUser(new Headers({ cookie, host: "localhost" }));
  return [(await session.json()) !== null, user !== null];
}

export async function roleNow({ cookie }: Visitor): Promise<Role | null> {
  const user = await currentUser(new Headers({ cookie, host: "localhost" }));
  return user?.role ?? null;
}

export async function actionsAbout(email: string): Promise<unknown[]> {
  const database = await db();
  return database
    .prepare("SELECT action FROM audit_log WHERE about = ? AND admin = ? ORDER BY id")
    .all(email, BOSS)
    .map(({ action }) => action);
}

export async function tracesOf(id: string, email: string): Promise<object> {
  const database = await db();
  const row = database
    .prepare(
      `SELECT (SELECT COUNT(*) FROM users WHERE id = $id) + (SELECT COUNT(*) FROM sessions WHERE userId = $id)
         + (SELECT COUNT(*) FROM accounts WHERE userId = $id) + (SELECT COUNT(*) FROM verifications WHERE value = $id)
         + (SELECT COUNT(*) FROM fables WHERE user_id = $id) + (SELECT COUNT(*) FROM password_tries WHERE person LIKE '%' || $person)
         AS traces, (SELECT COUNT(*) FROM fable_floor_pictures) AS pictures`,
    )
    .get({ $id: id, $person: fingerprint(email) });
  return { ...row };
}
