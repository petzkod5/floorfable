import { beforeEach, describe, expect, it, vi } from "vitest";

import { sendEmail } from "../../../../server/email.ts";
import { hashPassword } from "../../../../server/passwords.ts";
import { callAuth, cookieFrom, signIn, signUp, tempAccounts } from "../../../../test/accounts.ts";
import { eventually } from "../../../../test/eventually.ts";
import { follow, lastEmail, linkInEmail, resetToken } from "../../../../test/mailbox.ts";

vi.mock(import("../../../../server/email.ts"), () => ({
  canSendEmail: () => true,
  sendEmail: vi.fn<typeof sendEmail>(),
}));

vi.mock(import("../../../../server/passwords.ts"), async (load) => {
  const passwords = await load();
  return { ...passwords, hashPassword: vi.fn<typeof hashPassword>(passwords.hashPassword) };
});

tempAccounts();

describe("an email that someone else may have signed up with", () => {
  beforeEach(() => {
    vi.mocked(sendEmail).mockClear();
  });

  it("only ever get a password from whoever owns the mailbox", async () => {
    const email = "contested@example.com";
    await signUp({ email, password: "chosen by someone else" });
    await signUp({ email, password: "chosen by the owner" });
    await eventually(() => expect(lastEmail()?.text).toContain("/reset-password/"));
    const token = await resetToken();
    const taken = await signIn({ email, password: "chosen by someone else" });
    await callAuth("/reset-password", { token, newPassword: "set from the mailbox" });
    const owner = await signIn({ email, password: "set from the mailbox" });

    expect([taken.status, owner.status]).toStrictEqual([401, 200]);
  });

  it("don't bring back a stranger's password when the confirmation email is sent again", async () => {
    const email = "resent@example.com";
    await signUp({ email, password: "chosen by someone else" });
    await signUp({ email, password: "chosen by the owner" });
    await callAuth("/send-verification-email", { email, callbackURL: "/login" });
    const token = await resetToken();

    await expect(signIn({ email, password: "chosen by someone else" })).resolves.toHaveProperty("status", 401);
    expect(token).toMatch(/^\w{24}$/u);
  });

  it("ask for a password when an older link would confirm one without any", async () => {
    const email = "older-link@example.com";
    const signedUp = await signUp({ email });
    const older = linkInEmail();
    await signUp({ email });
    await eventually(() => expect(lastEmail()?.text).toContain("/reset-password/"));
    vi.mocked(sendEmail).mockClear();
    const opened = await follow(older, cookieFrom(signedUp));
    await eventually(() => expect(lastEmail()?.text).toContain("/reset-password/"));

    expect(opened.headers.get("location")).toBe("/login?error=PASSWORD_NEEDED");
    expect(cookieFrom(opened)).toBe("");
  });

  it("isn't confirmed by whoever opens the link, unless they know the password", async () => {
    const email = "unsolicited@example.com";
    const stranger = await signUp({ email, password: "chosen by someone else" });
    const opened = await follow(linkInEmail());
    await eventually(() => expect(lastEmail()?.text).toContain("/reset-password/"));
    const choice = { token: await resetToken(), newPassword: "set from the mailbox" };
    vi.mocked(hashPassword).mockRejectedValueOnce(new Error("The new password couldn't be saved."));
    const interrupted = await callAuth("/reset-password", choice);
    const taken = await signIn({ email, password: "chosen by someone else" });
    await callAuth("/reset-password", choice);
    const owner = await signIn({ email, password: "set from the mailbox" });

    expect(cookieFrom(stranger)).toMatch(/^floorfable-knows-password=\w{64}$/u);
    expect(opened.headers.get("location")).toBe("/login?error=PASSWORD_NEEDED");
    expect([interrupted.status, taken.status, owner.status]).toStrictEqual([500, 401, 200]);
  });

  it("is confirmed on another device once its owner has signed in there", async () => {
    const email = "two-devices@example.com";
    await signUp({ email });
    const elsewhere = await signIn({ email });
    const opened = await follow(linkInEmail(), cookieFrom(elsewhere));

    expect(elsewhere.status).toBe(403);
    expect(cookieFrom(opened)).toContain("session_token");
  });
});
