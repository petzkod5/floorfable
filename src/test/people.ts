import { beforeAll, vi } from "vitest";

import { PUT as changeAdmin } from "../app/api/admin/people/admin/route.ts";
import { PUT as changeBlock } from "../app/api/admin/people/blocked/route.ts";
import { POST as deleteAccount } from "../app/api/admin/people/delete/route.ts";
import { PUT as changeException } from "../app/api/admin/people/exception/route.ts";
import { GET as readHistory } from "../app/api/admin/people/history/route.ts";
import { PUT as changeSignIn } from "../app/api/admin/sign-in/route.ts";
import type { Role } from "../lib/access-rules.ts";
import { currentUser } from "../server/auth.ts";
import { currentDatabase } from "../server/current-database.ts";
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
  const person = await currentDatabase()
    .selectFrom("users")
    .select("id")
    .where("email", "=", email)
    .executeTakeFirstOrThrow();
  return person.id;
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

export async function turnSignIn(state: "on" | "off", headers = boss): Promise<Response> {
  const body = JSON.stringify({ isSignInOn: state === "on" });
  return changeSignIn(new Request("http://localhost/api/admin/sign-in", { method: "PUT", headers, body }));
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
  const entries = await currentDatabase()
    .selectFrom("audit_log")
    .select("action")
    .where("about", "=", email)
    .where("admin", "=", BOSS)
    .orderBy("id")
    .execute();
  return entries.map(({ action }) => action);
}
