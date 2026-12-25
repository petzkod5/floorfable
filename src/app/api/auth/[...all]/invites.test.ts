import { setTimeout as pause } from "node:timers/promises";

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { INVITE_LASTS_MS } from "../../../../lib/access-rules.ts";
import { db } from "../../../../server/db.ts";
import { sendEmail } from "../../../../server/email.ts";
import { callAuth, cookieFrom, newUser, setNewAccounts, signUp, tempAccounts } from "../../../../test/accounts.ts";
import { offerGitHub, signInWithGitHub } from "../../../../test/fake-github.ts";
import { invite, offerInvites, sendInvite } from "../../../../test/invites.ts";
import { follow, lastEmail, linkInEmail, resetToken } from "../../../../test/mailbox.ts";

vi.mock(import("../../../../server/email.ts"), () => ({
  canSendEmail: () => true,
  sendEmail: vi.fn<typeof sendEmail>(),
}));

tempAccounts();
offerGitHub();
offerInvites();

async function signUpWith(cookie: string, email: string) {
  const signedUp = await signUp({ email, cookie });
  return { link: linkInEmail(), cookie: cookieFrom(signedUp) };
}

async function open({ link, cookie }: { link: string; cookie: string }) {
  const { headers } = await follow(link, cookie);
  return headers.get("location");
}

async function ownLinkAfter(route: string, other: string) {
  const own = `before-${other}`;
  const cookie = await invite(own);
  const { link } = await signUpWith(cookie, own);
  await callAuth(route, { email: other, password: "correct horse battery", name: "Tester" }, { cookie });
  await pause(50);
  return open({ link, cookie: "" });
}

async function confirmed(name: string) {
  const database = await db();
  return database
    .prepare("SELECT email FROM users WHERE emailVerified = 1 AND email LIKE ? ORDER BY email")
    .all(`${name}%`)
    .map(({ email }) => email);
}

async function outcomes(email: string) {
  const database = await db();
  return database
    .prepare("SELECT outcome FROM invites WHERE email = ? ORDER BY rowid")
    .all(email)
    .map(({ outcome }) => outcome);
}

describe("an invite", () => {
  beforeEach(async () => {
    vi.mocked(sendEmail).mockClear();
    await setNewAccounts("invited");
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("makes one account, and only for the address that was typed last", async () => {
    const cookie = await invite("one@example.com");
    const mistyped = await signUpWith(cookie, "one-mistyped@example.com");
    const right = await signUpWith(cookie, "one-right@example.com");
    const places = [await open(mistyped), await open(right)];
    const again = await signUp({ email: "one-more@example.com", cookie });

    expect(places).toStrictEqual(["/login?error=USER_NOT_FOUND", "/login"]);
    await expect(again.json()).resolves.toMatchObject({ code: "INVITE_USED" });
    await expect(confirmed("one")).resolves.toStrictEqual(["one-right@example.com"]);
  });

  it("makes one account when someone confirms an address and joins with GitHub at the same time", async () => {
    const cookie = await invite("race@example.com");
    const byEmail = await signUpWith(cookie, "race-email@example.com");
    const [place, byGitHub] = await Promise.all([
      open(byEmail),
      signInWithGitHub("race-github@example.com", { cookie }),
    ]);

    expect([place === "/login", byGitHub.user !== null].filter(Boolean)).toHaveLength(1);
    await expect(confirmed("race")).resolves.toHaveLength(1);
    await expect(outcomes("race@example.com")).resolves.toStrictEqual(["used"]);
  });

  it("lets in someone new with GitHub, and stays unused when they already have an account", async () => {
    await setNewAccounts("open");
    await newUser("known@example.com");
    await setNewAccounts("invited");
    const cookie = await invite("service@example.com");
    const known = await signInWithGitHub("known@example.com", { cookie });
    const unused = await outcomes("service@example.com");
    const joined = await signInWithGitHub("service-github@example.com", { cookie });
    const second = await signInWithGitHub("service-second@example.com", { cookie });

    expect([known.user?.email, unused]).toStrictEqual(["known@example.com", [null]]);
    expect(joined.user?.email).toBe("service-github@example.com");
    expect(second.place).toBe("/login?error=INVITE_USED");
  });

  it("stops after 24 hours, also for someone who signed up in time", async () => {
    const cookie = await invite("late@example.com");
    vi.useFakeTimers({ now: Date.now() + INVITE_LASTS_MS - 60_000, toFake: ["Date"] });
    const signedUp = await signUpWith(cookie, "late-person@example.com");
    vi.setSystemTime(Date.now() + 60_000);
    const place = await open(signedUp);
    const byGitHub = await signInWithGitHub("late-github@example.com", { cookie });

    expect([place, byGitHub.place]).toStrictEqual(["/login?error=INVITE_EXPIRED", "/login?error=INVITE_EXPIRED"]);
    await expect(confirmed("late")).resolves.toStrictEqual([]);
  });

  it("isn't lost to a stranger who signs up with the same address, or whose own link is opened with it", async () => {
    const stranger = await invite("stranger@example.com");
    const owner = await invite("owner@example.com");
    await signUp({ email: "owner@example.com", cookie: stranger });
    await signUp({ email: "owner@example.com", cookie: owner });
    await vi.waitFor(() => expect(lastEmail()?.text).toContain("/reset-password/"));
    const token = await resetToken();
    vi.mocked(sendEmail).mockClear();
    await signUp({ email: "owner@example.com", cookie: stranger });
    await vi.waitFor(() => expect(lastEmail()?.text).toContain("/reset-password/"));
    const strangers = await signUpWith(stranger, "stranger@example.com");
    await open({ link: strangers.link, cookie: owner });
    await vi.waitFor(() => expect(lastEmail()?.text).toContain("/reset-password/"));
    await open(strangers);
    const chosen = await callAuth("/reset-password", { token, newPassword: "set from the mailbox" });

    expect(chosen.status).toBe(200);
    await expect(confirmed("owner")).resolves.toStrictEqual(["owner@example.com"]);
  });

  it("never brings in the password of someone who made the account again with the same link", async () => {
    const email = "victim@example.com";
    const cookie = await invite(email);
    const victim = await signUpWith(cookie, email);
    await signUp({ email: "elsewhere@example.com", cookie });
    await signUp({ email, password: "chosen by someone else", cookie });
    const place = await open({ link: linkInEmail(), cookie: victim.cookie });

    expect(place).toBe("/login?error=PASSWORD_NEEDED");
    await expect(confirmed("victim")).resolves.toStrictEqual([]);
  });

  it("is saved when a new password is asked for, so an older sign-up doesn't stop GitHub", async () => {
    const email = "returning@example.com";
    await signUpWith(await invite(email), email);
    const cookie = await invite(email);
    const refused = await signInWithGitHub(email, { cookie });
    vi.mocked(sendEmail).mockClear();
    await callAuth("/request-password-reset", { email, redirectTo: "/reset-password" }, { cookie });
    const chosen = await callAuth("/reset-password", { token: await resetToken(), newPassword: "from the mailbox" });
    const joined = await signInWithGitHub(email, { cookie });

    expect([refused.place, chosen.status]).toStrictEqual(["/login?error=account_not_linked", 200]);
    expect(joined.user?.email).toBe(email);
    await expect(outcomes(email)).resolves.toStrictEqual(["replaced", "used"]);
  });

  it("doesn't tell whoever has it which other addresses have an account", async () => {
    await setNewAccounts("open");
    await newUser("taken@example.com");
    await signUp({ email: "pending@example.com" });
    await setNewAccounts("invited");
    const signingUp = [
      await ownLinkAfter("/sign-up/email", "taken@example.com"),
      await ownLinkAfter("/sign-up/email", "nobody@example.com"),
    ];
    const asking = [
      await ownLinkAfter("/request-password-reset", "pending@example.com"),
      await ownLinkAfter("/request-password-reset", "unknown@example.com"),
    ];

    expect(new Set(signingUp)).toStrictEqual(new Set(["/login?error=USER_NOT_FOUND"]));
    expect(new Set(asking)).toStrictEqual(new Set(["/login?error=PASSWORD_NEEDED"]));
  });

  it("replaces an unused one for the same address, but isn't sent to someone with an account", async () => {
    const old = await signUpWith(await invite("Twice@example.com"), "twice-person@example.com");
    const cookie = await invite("twice@example.com");
    const place = await open(old);
    await open(await signUpWith(cookie, "twice@example.com"));
    const refused = await sendInvite("TWICE@example.com");

    expect(place).toBe("/login?error=INVITE_REPLACED");
    await expect(outcomes("twice@example.com")).resolves.toStrictEqual(["replaced", "used"]);
    expect(refused.status).toBe(409);
  });
});
