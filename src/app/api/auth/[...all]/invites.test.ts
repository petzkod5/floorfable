import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { INVITE_LASTS_MS } from "../../../../lib/access-rules.ts";
import { finishBackground } from "../../../../server/background.ts";
import { currentDatabase } from "../../../../server/current-database.ts";
import { sendEmail } from "../../../../server/email.ts";
import { listInvites } from "../../../../server/invites.ts";
import { callAuth, cookieFrom, newUser, setNewAccounts, signUp, tempAccounts } from "../../../../test/accounts.ts";
import { eventually } from "../../../../test/eventually.ts";
import { offerGitHub, signInWithGitHub } from "../../../../test/fake-github.ts";
import {
  cancelInvite,
  invite,
  offerInvites,
  openInvite,
  sendInvite,
  sendInviteAgain,
} from "../../../../test/invites.ts";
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
  await finishBackground();
  return open({ link, cookie: "" });
}

async function confirmed(name: string) {
  const people = await currentDatabase()
    .selectFrom("users")
    .select("email")
    .where("emailVerified", "=", true)
    .where("email", "like", `${name}%`)
    .orderBy("email")
    .execute();
  return people.map(({ email }) => email);
}

function invitesTo(email: string) {
  return currentDatabase()
    .selectFrom("invites")
    .select(["id", "outcome"])
    .where("email", "=", email)
    .orderBy("sent_at");
}

async function outcomes(email: string) {
  const invites = await invitesTo(email).execute();
  return invites.map(({ outcome }) => outcome);
}

async function newestInvite(email: string) {
  const invites = await invitesTo(email).execute();
  return invites.at(-1)?.id ?? "";
}

async function changesTo(email: string) {
  const entries = await currentDatabase()
    .selectFrom("audit_log")
    .select("action")
    .where("about", "=", email)
    .orderBy("id")
    .execute();
  return entries.map(({ action }) => action);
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
    await eventually(() => expect(lastEmail()?.text).toContain("/reset-password/"));
    const token = await resetToken();
    vi.mocked(sendEmail).mockClear();
    await signUp({ email: "owner@example.com", cookie: stranger });
    await eventually(() => expect(lastEmail()?.text).toContain("/reset-password/"));
    const strangers = await signUpWith(stranger, "stranger@example.com");
    await open({ link: strangers.link, cookie: owner });
    await eventually(() => expect(lastEmail()?.text).toContain("/reset-password/"));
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

  it("lets nobody in once it's cancelled or sent again, also those who signed up with it", async () => {
    const email = "stopped@example.com";
    const cookie = await invite(email);
    const signedUp = await signUpWith(cookie, "stopped-person@example.com");
    const id = await newestInvite(email);
    const cancelled = await cancelInvite(id);
    const byEmail = await open(signedUp);
    const byGitHub = await signInWithGitHub("stopped-git@example.com", { cookie });
    const again = await Promise.all([sendInviteAgain(id), sendInviteAgain(id)]);
    const afterwards = await open(signedUp);
    await open(await signUpWith(await openInvite(linkInEmail()), "stopped-new@example.com"));

    expect(cancelled.status).toBe(204);
    expect([byEmail, byGitHub.place]).toStrictEqual(["/login?error=INVITE_CANCELLED", "/login?error=INVITE_CANCELLED"]);
    expect(again.map(({ status }) => status).toSorted((one, other) => one - other)).toStrictEqual([201, 409]);
    expect(afterwards).toBe("/login?error=INVITE_REPLACED");
    await expect(confirmed("stopped")).resolves.toStrictEqual(["stopped-new@example.com"]);
    await expect(changesTo(email)).resolves.toStrictEqual(["sent-invite", "cancelled-invite", "sent-invite-again"]);
  });

  it("still works when its email couldn't be sent, and the list and the audit log say so", async () => {
    const email = "unreached@example.com";
    vi.mocked(sendEmail).mockRejectedValueOnce(new Error("The email service is down."));
    const sent = await sendInvite(email);
    const failed = await listInvites();
    await sendInviteAgain(await newestInvite(email));
    const again = await listInvites();

    await expect(sent.json()).resolves.toMatchObject({ wasEmailed: false, invite: { state: "waiting" } });
    expect(failed.find((one) => one.email === email)).toMatchObject({ state: "waiting", hasFailedEmail: true });
    expect(again.find((one) => one.email === email)).toMatchObject({ state: "waiting", hasFailedEmail: false });
    await expect(changesTo(email)).resolves.toStrictEqual([
      "sent-invite",
      "failed-to-email-invite",
      "sent-invite-again",
    ]);
  });

  it("can't be sent again or cancelled once it's used, nor sent again to someone with an account", async () => {
    await open(await signUpWith(await invite("spent@example.com"), "spent-person@example.com"));
    const used = await newestInvite("spent@example.com");
    await invite("spent-person-too@example.com");
    await open(await signUpWith(await invite("spent-other@example.com"), "spent-person-too@example.com"));
    const pointless = await newestInvite("spent-person-too@example.com");
    const refused = [await sendInviteAgain(used), await cancelInvite(used), await sendInviteAgain(pointless)];

    expect(refused.map(({ status }) => status)).toStrictEqual([409, 409, 409]);
    await expect(outcomes("spent@example.com")).resolves.toStrictEqual(["used"]);
    await expect(outcomes("spent-person-too@example.com")).resolves.toStrictEqual([null]);
  });
});
