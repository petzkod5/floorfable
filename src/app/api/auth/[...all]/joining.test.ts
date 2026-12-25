import { beforeEach, describe, expect, it, vi } from "vitest";
import { z } from "zod";

import { currentUser } from "../../../../server/auth.ts";
import { db } from "../../../../server/db.ts";
import { sendEmail } from "../../../../server/email.ts";
import {
  callAuth,
  cookieFrom,
  newUser,
  setNewAccounts,
  signIn,
  signUp,
  tempAccounts,
} from "../../../../test/accounts.ts";
import { offerApple, signInWithApple } from "../../../../test/fake-apple.ts";
import { offerGitHub, signInWithGitHub } from "../../../../test/fake-github.ts";
import { follow, linkInEmail, resetToken } from "../../../../test/mailbox.ts";

vi.mock(import("../../../../server/email.ts"), () => ({
  canSendEmail: () => true,
  sendEmail: vi.fn<typeof sendEmail>(),
}));

const codeSchema = z.object({ code: z.string().optional() });

tempAccounts();
offerGitHub();
offerApple();

async function codeOf(response: Response) {
  return codeSchema.parse(await response.json()).code;
}

async function askForPassword(email: string) {
  return callAuth("/request-password-reset", { email, redirectTo: "/reset-password" });
}

async function accountsOf(email: string) {
  const database = await db();
  return database.prepare("SELECT emailVerified FROM users WHERE email = ?").all(email);
}

describe("joining", () => {
  beforeEach(async () => {
    vi.mocked(sendEmail).mockClear();
    vi.stubEnv("ADMIN_EMAILS", "Owner@Example.com, second@example.com");
    await setNewAccounts("open");
  });

  it.each([
    ["open", undefined, "/", 1],
    ["invited", "INVITE_ONLY", "/login?error=INVITE_ONLY&error_description=INVITE_ONLY", 0],
    ["closed", "CLOSED", "/login?error=CLOSED&error_description=CLOSED", 0],
  ] as const)("follows the setting when new accounts are %s", async (setting, code, place, made) => {
    const resident = `resident-${setting}@example.com`;
    await newUser(resident);
    await setNewAccounts(setting);
    const byEmail = await signUp({ email: `email-${setting}@example.com` });
    const byGitHub = await signInWithGitHub(`github-${setting}@example.com`);
    const returning = await signInWithGitHub(resident);

    await expect(codeOf(byEmail)).resolves.toBe(code);
    expect(byGitHub.place).toBe(place);
    expect([byGitHub.user].filter(Boolean)).toHaveLength(made);
    await expect(accountsOf(`github-${setting}@example.com`)).resolves.toHaveLength(made);
    expect(returning.user?.email).toBe(resident);
  });

  it("gives every address the same answer when signing up isn't allowed", async () => {
    await newUser("taken@example.com");
    await signUp({ email: "unconfirmed@example.com" });
    await setNewAccounts("invited");
    const addresses = ["new", "taken", "unconfirmed", "owner", "OWNER"].map((name) => `${name}@example.com`);
    const responses = await Promise.all(addresses.map(async (email) => signUp({ email })));
    const answers = await Promise.all(
      responses.map(async (response) => ({
        status: response.status,
        body: await response.text(),
        headers: [...response.headers],
      })),
    );

    expect(answers[0]?.status).toBe(403);
    expect(new Set(answers.map((answer) => JSON.stringify(answer))).size).toBe(1);
  });

  it("is checked again when the address is confirmed, through either link", async () => {
    const email = "late@example.com";
    const signedUp = await signUp({ email });
    const link = linkInEmail();
    await setNewAccounts("invited");
    const opened = await follow(link, cookieFrom(signedUp));
    await askForPassword(email);
    const choice = { token: await resetToken(), newPassword: "set from the mailbox" };
    const refused = await callAuth("/reset-password", choice);
    const withOldPassword = await codeOf(await signIn({ email }));
    await setNewAccounts("open");
    const changed = await callAuth("/reset-password", choice);
    const signedIn = await signIn({ email, password: choice.newPassword });

    expect(opened.headers.get("location")).toBe("/login?error=INVITE_ONLY");
    expect(cookieFrom(opened)).toBe("");
    expect([refused.status, changed.status, signedIn.status]).toStrictEqual([403, 200, 200]);
    expect(withOldPassword).toBe("EMAIL_NOT_VERIFIED");
  });

  it("always works for a super admin, without telling strangers who that is", async () => {
    await setNewAccounts("closed");
    const addresses = ["owner@example.com", "OWNER@example.com", "nobody@example.com"];
    const asked = await Promise.all(addresses.map(async (email) => askForPassword(email)));
    const answers = await Promise.all(asked.map(async (response) => response.text()));
    const made = await accountsOf("owner@example.com");
    await callAuth("/reset-password", { token: await resetToken(), newPassword: "set from the mailbox" });
    const signedIn = await signIn({ email: "owner@example.com", password: "set from the mailbox" });
    const owner = await currentUser(new Headers({ cookie: cookieFrom(signedIn), host: "localhost" }));
    const second = await signInWithGitHub("second@example.com");

    expect(new Set(answers).size).toBe(1);
    expect(made).toMatchObject([{ emailVerified: 0 }]);
    await expect(accountsOf("nobody@example.com")).resolves.toStrictEqual([]);
    expect([owner?.role, second.user?.role]).toStrictEqual(["super", "super"]);
  });

  it.each([
    ["GitHub", signInWithGitHub],
    ["Apple", signInWithApple],
  ])("doesn't tell who has an account when %s hasn't confirmed the address", async (_, signInWith) => {
    await newUser("known@example.com");
    const known = await signInWith("known@example.com", false);
    const unknown = await signInWith("unknown@example.com", false);

    expect(known.place).toContain("error=EMAIL_UNCONFIRMED_THERE");
    expect(unknown).toStrictEqual(known);
  });
});
