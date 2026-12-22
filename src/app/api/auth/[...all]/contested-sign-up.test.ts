import { beforeEach, describe, expect, it, vi } from "vitest";

import { sendEmail } from "../../../../server/email.ts";
import { callAuth, cookieFrom, signIn, signUp, tempAccounts } from "../../../../test/accounts.ts";
import { follow, lastEmail, linkInEmail, resetToken } from "../../../../test/mailbox.ts";

vi.mock(import("../../../../server/email.ts"), () => ({
  canSendEmail: () => true,
  sendEmail: vi.fn<typeof sendEmail>(),
}));

tempAccounts();

describe("accounts that two people signed up for", () => {
  beforeEach(() => {
    vi.mocked(sendEmail).mockClear();
  });

  it("only ever get a password from whoever owns the mailbox", async () => {
    const email = "contested@example.com";
    await signUp({ email, password: "chosen by someone else" });
    await signUp({ email, password: "chosen by the owner" });
    await vi.waitFor(() => expect(lastEmail()?.text).toContain("/reset-password/"));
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
    await signUp({ email });
    const older = linkInEmail();
    await signUp({ email });
    await vi.waitFor(() => expect(lastEmail()?.text).toContain("/reset-password/"));
    vi.mocked(sendEmail).mockClear();
    const opened = await follow(older);
    await vi.waitFor(() => expect(lastEmail()?.text).toContain("/reset-password/"));

    expect(opened.headers.get("location")).toBe("/login?error=PASSWORD_NEEDED");
    expect(cookieFrom(opened)).toBe("");
  });
});
