import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { z } from "zod";

import { currentDatabase } from "../../../../server/current-database.ts";
import type { sendEmail } from "../../../../server/email.ts";
import {
  callAuth,
  cookieFrom,
  countJoining,
  newUser,
  setNewAccounts,
  signIn,
  signUp,
  tempAccounts,
} from "../../../../test/accounts.ts";
import { save, titles } from "../../../../test/fables.ts";
import { offerApple, signInWithApple } from "../../../../test/fake-apple.ts";
import { offerGitHub, signInWithGitHub } from "../../../../test/fake-github.ts";
import { holdSave } from "../../../../test/held-requests.ts";
import { invite, offerInvites } from "../../../../test/invites.ts";
import { follow, linkInEmail, resetToken } from "../../../../test/mailbox.ts";
import {
  boss,
  BOSS,
  idOf,
  isSignedIn,
  newAdmin,
  offerPeople,
  OTHER_BOSS,
  setAdmin,
  setBlocked,
  setException,
} from "../../../../test/people.ts";
import type { Visitor } from "../../../../test/people.ts";
import { PUT as changeSignIn } from "./route.ts";

vi.mock(import("../../../../server/email.ts"), () => ({
  canSendEmail: () => true,
  sendEmail: vi.fn<typeof sendEmail>(),
}));

const codeSchema = z.object({ code: z.string().optional() });

tempAccounts();
offerGitHub();
offerApple();
offerInvites();
offerPeople();

async function turnSignIn(state: "on" | "off", headers = boss) {
  const body = JSON.stringify({ isSignInOn: state === "on" });
  return changeSignIn(new Request("http://localhost/api/admin/sign-in", { method: "PUT", headers, body }));
}

async function codeOf(answer: Promise<Response>) {
  const response = await answer;
  return codeSchema.parse(await response.json()).code ?? response.status;
}

async function whoIsSignedIn(visitors: Record<string, Visitor>) {
  const answers = await Promise.all(
    Object.entries(visitors).map(async ([name, visitor]) => ({ name, isIn: await isSignedIn(visitor) })),
  );
  return answers.filter(({ isIn }) => isIn.includes(true)).map(({ name }) => name);
}

async function saveSessionsAgain(change: () => Promise<unknown>) {
  const underWay = await currentDatabase().selectFrom("sessions").selectAll().execute();
  await change();
  const sessions = currentDatabase().insertInto("sessions").values(underWay);
  await sessions.onConflict((conflict) => conflict.doNothing()).execute();
}

async function switches() {
  const entries = await currentDatabase()
    .selectFrom("audit_log")
    .select(["action", "signed_out"])
    .where("action", "like", "turned-%")
    .orderBy("id")
    .execute();
  return entries.map((entry) => Object.values(entry));
}

describe("turning sign-in off", () => {
  beforeEach(async () => {
    const database = currentDatabase();
    const admins = database.selectFrom("users").select("id").where("is_admin", "=", true);
    await database.deleteFrom("audit_log").execute();
    await database.deleteFrom("sessions").where("userId", "in", admins).execute();
  });

  afterEach(async () => {
    await turnSignIn("on");
  });

  it("signs out all but super admins and exceptions, and lets only admins and exceptions back in", async () => {
    const visitors = {
      super: await newUser(OTHER_BOSS),
      exception: await newUser("exception@example.com"),
      spared: await newAdmin("spared@example.com"),
      admin: await newAdmin("admin@example.com"),
      user: await newUser("user@example.com"),
      blocked: await newUser("blocked@example.com"),
      idle: await newUser("idle@example.com"),
    };
    await signIn({ email: "user@example.com" });
    await save(visitors.user, { title: "Kept" });
    await Promise.all(
      ["exception", "spared", "blocked"].map(async (name) => setException(await idOf(`${name}@example.com`), true)),
    );
    await setBlocked(await idOf("blocked@example.com"), true);
    const database = currentDatabase();
    const idle = database.updateTable("sessions").where("userId", "=", await idOf("idle@example.com"));
    await idle.set({ expiresAt: new Date(Date.now() - 1000) }).execute();
    const saving = await holdSave(visitors.admin, await save(visitors.admin));
    await turnSignIn("off");
    const saved = await saving.finish();
    const stayed = await whoIsSignedIn(visitors);
    const names = ["exception", "spared", "admin", "user", "blocked"];
    const byPassword = await Promise.all(names.map(async (name) => codeOf(signIn({ email: `${name}@example.com` }))));
    const byService = [await signInWithGitHub("user@example.com"), await signInWithApple("user@example.com")];
    const tries = await database.selectFrom("password_tries").selectAll().where("kind", "=", "password").execute();
    await turnSignIn("on");
    const revived = await isSignedIn(visitors.user);
    const again = cookieFrom(await signIn({ email: "user@example.com" }));

    expect(stayed).toStrictEqual(["super", "exception", "spared"]);
    expect(saved).toBe(401);
    expect(byPassword).toStrictEqual([200, 200, 200, "PAUSED", "BLOCKED"]);
    expect(byService).toMatchObject([{ user: null }, { user: null }]);
    expect(byService.map(({ place }) => place?.replace(/&.*/u, ""))).toStrictEqual(
      Array.from({ length: 2 }, () => "/login?error=PAUSED"),
    );
    expect(tries).toStrictEqual([]);
    expect(revived).toStrictEqual([false, false]);
    await expect(titles({ cookie: again })).resolves.toStrictEqual(["Kept"]);
    await expect(switches()).resolves.toStrictEqual([
      ["turned-sign-in-off", 2],
      ["turned-sign-in-on", null],
    ]);
  });

  it("lets nobody new join, not even with an invite, which works again afterwards", async () => {
    await newUser("taken@example.com");
    const pending = await signUp({ email: "pending@example.com" });
    const link = linkInEmail();
    await callAuth("/request-password-reset", { email: "pending@example.com", redirectTo: "/reset-password" });
    const choice = { token: await resetToken(), newPassword: "set from the mailbox" };
    const cookie = await invite("friend@example.com");
    await turnSignIn("off");
    const signedUp = await Promise.all([
      codeOf(signUp({ email: "stranger@example.com" })),
      codeOf(signUp({ email: "friend@example.com", cookie })),
      codeOf(signUp({ email: "taken@example.com" })),
      codeOf(signUp({ email: OTHER_BOSS })),
      codeOf(callAuth("/reset-password", choice)),
    ]);
    const arrived = [
      await signInWithGitHub("friend@example.com", { cookie }),
      await signInWithApple("friend@example.com", { cookie }),
    ];
    const confirmed = await follow(link, cookieFrom(pending));
    vi.stubEnv("ADMIN_EMAILS", `${BOSS}, late-boss@example.com`);
    const lateBoss = await signInWithGitHub("late-boss@example.com", { cookie });
    await turnSignIn("on");
    const chosen = await codeOf(callAuth("/reset-password", choice));
    await setNewAccounts("invited");
    const friend = await signInWithGitHub("friend@example.com", { cookie });
    await setNewAccounts("open");

    expect(new Set(signedUp)).toStrictEqual(new Set(["PAUSED"]));
    expect(arrived).toStrictEqual(Array.from({ length: 2 }, () => ({ place: "/login?error=PAUSED", user: null })));
    expect(confirmed.headers.get("location")).toBe("/login?error=PAUSED");
    expect([lateBoss.user?.role, friend.user?.role]).toStrictEqual(["super", "user"]);
    expect(chosen).toBe(200);
  });

  it("goes before sign-ups that are waiting, which are then refused", async () => {
    const joining = Array.from({ length: 6 }, async (_, index) =>
      codeOf(signUp({ email: `flood${index}@example.com` })),
    );
    await vi.waitFor(async () => expect(countJoining()).resolves.toBeGreaterThan(0));
    await turnSignIn("off");
    const codes = await Promise.all(joining);

    expect(codes.filter((code) => code === "PAUSED").length).toBeGreaterThan(2);
  });

  it("leaves no session that works again later, also of someone who was just signing in", async () => {
    const visitors = {
      user: await newUser("slow@example.com"),
      exception: await newUser("slow-exception@example.com"),
      admin: await newUser("slow-admin@example.com"),
    };
    await saveSessionsAgain(async () => turnSignIn("off"));
    await setException(await idOf("slow-exception@example.com"), true);
    await setAdmin(await idOf("slow-admin@example.com"), true);
    const duringIt = await whoIsSignedIn(visitors);
    await turnSignIn("on");

    expect(duringIt).toStrictEqual([]);
    await expect(whoIsSignedIn(visitors)).resolves.toStrictEqual([]);
  });

  it("signs out someone who stops being an exception meanwhile, and leaves other admins alone", async () => {
    const visitors = { user: await newUser("former@example.com"), admin: await newAdmin("former-admin@example.com") };
    const ids = [await idOf("former@example.com"), await idOf("former-admin@example.com")];
    await Promise.all(ids.map(async (id) => setException(id, true)));
    await turnSignIn("off");
    const before = await whoIsSignedIn(visitors);
    await Promise.all(ids.map(async (id) => setException(id, false)));
    const after = await whoIsSignedIn(visitors);
    const admin = { cookie: cookieFrom(await signIn({ email: "former-admin@example.com" })) };
    await setAdmin(await idOf("former-admin@example.com"), true);

    expect([before, after]).toStrictEqual([["user", "admin"], []]);
    await expect(whoIsSignedIn({ admin })).resolves.toStrictEqual(["admin"]);
    await expect(codeOf(signIn({ email: "former@example.com" }))).resolves.toBe("PAUSED");
  });

  it("is only for super admins, and changes nothing when it's already off", async () => {
    const admin = await newAdmin("curious@example.com");
    const refused = await turnSignIn("off", admin);
    const both = await Promise.all([turnSignIn("off"), turnSignIn("off")]);
    const again = { cookie: cookieFrom(await signIn({ email: "curious@example.com" })) };
    await turnSignIn("off");

    expect([refused, ...both].map(({ status }) => status)).toStrictEqual([403, 200, 200]);
    await expect(isSignedIn(again)).resolves.toStrictEqual([true, true]);
    await expect(switches()).resolves.toHaveLength(1);
  });
});
