import { sql } from "kysely";
import { beforeAll, describe, expect, it, vi } from "vitest";

import type { adminRoute } from "../../../../server/admin.ts";
import { currentDatabase } from "../../../../server/current-database.ts";
import { requireSetting } from "../../../../server/env.ts";
import { readSettings } from "../../../../server/settings.ts";
import { callAuth, newUser, setUnconfirmed, signUp, tempAccounts } from "../../../../test/accounts.ts";
import { overlap } from "../../../../test/overlap.ts";
import { slowBody } from "../../../../test/slow-body.ts";
import { PUT as change } from "./route.ts";

type Route = ReturnType<typeof adminRoute>;
type Visit = { method: keyof Route; headers: Record<string, string> };

const METHODS = ["GET", "HEAD", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"] as const;
const CLOSED = JSON.stringify({ newAccounts: "closed" });

tempAccounts();

function ask(method: string, headers: Record<string, string>, body: ReadableStream | null = null) {
  const address = "http://localhost/api/admin/new-accounts";
  return new Request(address, { method, headers, body, ...(body && { duplex: "half" }) });
}

async function answerOf(route: Route, { method, headers }: Visit) {
  const response = await route[method](ask(method, headers));
  return { status: response.status, headers: [...response.headers], body: await response.text() };
}

describe("changing who can create an account", () => {
  beforeAll(() => {
    vi.stubEnv("ADMIN_EMAILS", "Boss@example.com, unconfirmed@example.com");
  });

  it("looks like a path that doesn't exist to everyone but admins", async () => {
    const boss = await newUser("boss@example.com");
    const resident = await newUser("resident@example.com");
    const unconfirmed = await newUser("unconfirmed@example.com");
    await setUnconfirmed("unconfirmed@example.com");
    const strangers = [
      { cookie: "" },
      { cookie: resident.cookie },
      { cookie: unconfirmed.cookie },
      { cookie: boss.cookie, "sec-fetch-site": "cross-site" },
    ];
    const visits = METHODS.flatMap((method) => strangers.map((headers) => ({ method, headers })));
    const answersOf = async (route: Route) => Promise.all(visits.map(async (visit) => answerOf(route, visit)));
    const missing = await answersOf(await import("../../[...elsewhere]/route.ts"));

    expect(new Set(missing.map((answer) => answer.status))).toStrictEqual(new Set([404]));
    await expect(answersOf(await import("./route.ts"))).resolves.toStrictEqual(missing);
    await expect(answersOf(await import("../audit-log/route.ts"))).resolves.toStrictEqual(missing);
    await expect(answersOf(await import("../people/route.ts"))).resolves.toStrictEqual(missing);
    await expect(answersOf(await import("../usage/route.ts"))).resolves.toStrictEqual(missing);
    await expect(readSettings()).resolves.toMatchObject({ newAccounts: "open" });
  });

  it("doesn't look like a missing path to an admin while the database is away", async () => {
    const headers = await newUser("boss@example.com");
    const address = requireSetting("DATABASE_URL");
    vi.stubEnv("DATABASE_URL", "postgres://127.0.0.1:1/away");
    const lookedUp = answerOf(await import("../settings/route.ts"), { method: "GET", headers });

    await expect(lookedUp).rejects.toThrow("ECONNREFUSED");

    vi.stubEnv("DATABASE_URL", address);
  });

  it("is refused for an admin who isn't a super admin", async () => {
    const { cookie } = await newUser("admin@example.com");
    const admins = currentDatabase().updateTable("users").where("email", "=", "admin@example.com");
    await admins.set({ is_admin: true }).execute();
    const { status } = await change(ask("PUT", { cookie }, new Blob([CLOSED]).stream()));

    expect(status).toBe(403);
    await expect(readSettings()).resolves.toMatchObject({ newAccounts: "open" });
  });

  it("can't be finished once the session that asked has ended", async () => {
    const { cookie } = await newUser("boss@example.com");
    const { body, reading, arrive } = slowBody(CLOSED);
    const changing = change(ask("PUT", { cookie }, body));
    await reading;
    await callAuth("/sign-out", {}, { cookie });
    arrive();
    const { status } = await changing;

    expect(status).toBe(404);
    await expect(readSettings()).resolves.toMatchObject({ newAccounts: "open" });
  });

  it("is kept, with its audit entry, when a sign-up that was being saved fails", async () => {
    const { cookie } = await newUser("boss@example.com");
    const accounts = sql.table("accounts");
    await sql`ALTER TABLE ${accounts} ADD CONSTRAINT nobody CHECK ("providerId" = '') NOT VALID`.execute(
      currentDatabase(),
    );
    const [joined, changed] = await overlap(
      sql`LOCK TABLE ${accounts} IN SHARE MODE`,
      async () => signUp({ email: "unlucky@example.com" }),
      async () => change(ask("PUT", { cookie }, new Blob([CLOSED]).stream())),
    );
    await sql`ALTER TABLE ${accounts} DROP CONSTRAINT nobody`.execute(currentDatabase());

    expect([joined.status, changed.status]).toStrictEqual([500, 200]);
    await expect(readSettings()).resolves.toMatchObject({ newAccounts: "closed" });
    await expect(currentDatabase().selectFrom("audit_log").selectAll().execute()).resolves.toMatchObject([
      { admin: "boss@example.com", action: "changed-new-accounts", value_before: "open", value_after: "closed" },
    ]);
  });
});
