import { sql } from "kysely";
import { afterAll, beforeAll, vi } from "vitest";

import type { NewAccounts } from "../lib/access-rules.ts";
import { auth } from "../server/auth.ts";
import { finishBackground } from "../server/background.ts";
import { closeDatabases, currentDatabase } from "../server/current-database.ts";
import { startPasswordTry } from "../server/lockout.ts";
import { saveNewAccounts } from "../server/settings.ts";
import { tempDatabase } from "./database.ts";

type Person = { email: string; password?: string; cookie?: string };

const PASSWORD = "correct horse battery";
let requestCount = 0;

export function tempAccounts(): void {
  const temp = tempDatabase();

  beforeAll(async () => {
    vi.stubEnv("DATABASE_URL", temp.url);
    await setNewAccounts("open");
  });

  afterAll(async () => {
    await finishBackground();
    await closeDatabases();
    vi.unstubAllEnvs();
  });
}

export async function setNewAccounts(newAccounts: NewAccounts): Promise<void> {
  await saveNewAccounts(newAccounts);
}

export async function callAuth(route: string, body: object, headers: Record<string, string> = {}): Promise<Response> {
  const { handler } = await auth();
  const answer = await handler(
    new Request(`http://localhost/api/auth${route}`, {
      method: "POST",
      body: body instanceof URLSearchParams ? body : JSON.stringify(body),
      headers: {
        "content-type": "application/json",
        origin: "http://localhost",
        "x-forwarded-for": differentAddress(),
        ...headers,
      },
    }),
  );
  await finishBackground();
  return answer;
}

export async function signUp({ email, password = PASSWORD, cookie = "" }: Person): Promise<Response> {
  return callAuth("/sign-up/email", { email, password, name: "Tester", callbackURL: "/login" }, { cookie });
}

export async function signIn({ email, password = PASSWORD }: Person): Promise<Response> {
  return callAuth("/sign-in/email", { email, password });
}

export async function askForPassword(email: string): Promise<Response> {
  return callAuth("/request-password-reset", { email, redirectTo: "/reset-password" });
}

export async function newUser(email: string): Promise<{ cookie: string }> {
  await signUp({ email });
  await currentDatabase()
    .updateTable("users")
    .set({ emailVerified: true, last_seen_at: new Date() })
    .where("email", "=", email.toLowerCase())
    .execute();
  return { cookie: cookieFrom(await signIn({ email })) };
}

export async function setUnconfirmed(email: string): Promise<void> {
  await currentDatabase()
    .updateTable("users")
    .set({ emailVerified: false })
    .where("email", "=", email.toLowerCase())
    .execute();
}

export async function countJoining(): Promise<number> {
  const { rows } = await sql<{ joining: number }>`
    SELECT count(*) AS joining FROM pg_locks JOIN pg_database ON pg_database.oid = pg_locks.database
    WHERE datname = current_database() AND locktype = 'advisory' AND mode = 'ShareLock' AND granted
  `.execute(currentDatabase());
  return rows[0]?.joining ?? 0;
}

export async function tryPasswords(email: string, times: number, now?: number): Promise<boolean[]> {
  return Promise.all(Array.from({ length: times }, async () => startPasswordTry(email, now)));
}

export function cookieFrom(response: Response): string {
  return response.headers
    .getSetCookie()
    .map((cookie) => cookie.replace(/;.*$/u, ""))
    .join("; ");
}

export async function shapeOf(response: Response): Promise<string> {
  const body = await response.text();
  const seen = JSON.stringify([response.status, [...response.headers], body]);
  return seen
    .replace(/(?:taken|free)@/u, "someone@")
    .replaceAll(/\d{4}-\d\d-\d\dT[\d:.]+Z/gu, "time")
    .replaceAll(/\b[\da-f]{64}\b/gu, "64 hex digits")
    .replaceAll(/\b[\dA-Za-z]{32}\b/gu, "32 letters");
}

function differentAddress(): string {
  requestCount += 1;
  return `10.0.${Math.floor(requestCount / 250)}.${(requestCount % 250) + 1}`;
}
