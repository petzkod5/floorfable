import { setTimeout as pause } from "node:timers/promises";

import { beforeAll, describe, expect, it, vi } from "vitest";

import type { adminRoute } from "../../../../server/admin.ts";
import { db } from "../../../../server/db.ts";
import { hashPassword } from "../../../../server/passwords.ts";
import { readSettings } from "../../../../server/settings.ts";
import { callAuth, newUser, signUp, tempAccounts } from "../../../../test/accounts.ts";
import { slowBody } from "../../../../test/slow-body.ts";
import { PUT as change } from "./route.ts";

vi.mock(import("../../../../server/passwords.ts"), async (load) => {
  const passwords = await load();
  return { ...passwords, hashPassword: vi.fn<typeof hashPassword>(passwords.hashPassword) };
});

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
    const database = await db();
    database.exec("UPDATE users SET emailVerified = 0 WHERE email = 'unconfirmed@example.com'");
    const strangers = [
      { cookie: "" },
      { cookie: resident.cookie },
      { cookie: unconfirmed.cookie },
      { cookie: boss.cookie, "sec-fetch-site": "cross-site" },
    ];
    const visits = METHODS.flatMap((method) => strangers.map((headers) => ({ method, headers })));
    const [here, auditLog, nowhere] = await Promise.all([
      import("./route.ts"),
      import("../audit-log/route.ts"),
      import("../../[...elsewhere]/route.ts"),
    ]);
    const answers = await Promise.all(visits.map(async (visit) => answerOf(here, visit)));
    const answersOfLog = await Promise.all(visits.map(async (visit) => answerOf(auditLog, visit)));
    const missing = await Promise.all(visits.map(async (visit) => answerOf(nowhere, visit)));

    expect(answers).toStrictEqual(missing);
    expect(answersOfLog).toStrictEqual(missing);
    expect(new Set(answers.map((answer) => answer.status))).toStrictEqual(new Set([404]));
    expect(readSettings(database).newAccounts).toBe("open");
  });

  it("is refused for an admin who isn't a super admin", async () => {
    const { cookie } = await newUser("admin@example.com");
    const database = await db();
    database.exec("UPDATE users SET is_admin = 1 WHERE email = 'admin@example.com'");
    const { status } = await change(ask("PUT", { cookie }, new Blob([CLOSED]).stream()));

    expect(status).toBe(403);
    expect(readSettings(database).newAccounts).toBe("open");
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
    expect(readSettings(await db()).newAccounts).toBe("open");
  });

  it("is kept, with its audit entry, when a sign-up that was being saved fails", async () => {
    const { cookie } = await newUser("boss@example.com");
    const database = await db();
    const { body, reading, arrive } = slowBody(CLOSED);
    const changing = change(ask("PUT", { cookie }, body));
    await reading;
    const hashing = Promise.withResolvers<null>();
    const failure = Promise.withResolvers<string>();
    vi.mocked(hashPassword).mockImplementationOnce(async () => {
      hashing.resolve(null);
      return failure.promise;
    });
    const joining = signUp({ email: "unlucky@example.com" });
    await hashing.promise;
    arrive();
    await pause(50);
    const wasSaving = database.isTransaction;
    failure.reject(new Error("The password couldn't be hashed."));
    const [joined, changed] = await Promise.all([joining, changing]);

    expect([wasSaving, joined.status, changed.status]).toStrictEqual([true, 500, 200]);
    expect(readSettings(database).newAccounts).toBe("closed");
    expect(database.prepare("SELECT admin, action, value_before, value_after FROM audit_log").all()).toMatchObject([
      { admin: "boss@example.com", action: "changed-new-accounts", value_before: "open", value_after: "closed" },
    ]);
  });
});
