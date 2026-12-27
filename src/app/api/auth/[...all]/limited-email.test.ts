import { beforeEach, describe, expect, it, vi } from "vitest";

import { sendEmail } from "../../../../server/email.ts";
import { askForPassword, callAuth, newUser, signIn, signUp, tempAccounts } from "../../../../test/accounts.ts";
import { eventually } from "../../../../test/eventually.ts";
import { lastEmail, resetToken } from "../../../../test/mailbox.ts";

vi.mock(import("../../../../server/email.ts"), () => ({
  canSendEmail: () => true,
  sendEmail: vi.fn<typeof sendEmail>(),
}));

tempAccounts();

const subjects = () => vi.mocked(sendEmail).mock.calls.map(([{ subject }]) => subject);

async function flood(ask: () => Promise<Response>) {
  const answers = await Promise.all(Array.from({ length: 8 }, ask));
  const texts = await Promise.all(answers.map(async (answer) => `${answer.status} ${await answer.text()}`));
  return new Set(texts);
}

describe("emails that anyone can ask for", () => {
  beforeEach(() => {
    vi.mocked(sendEmail).mockReset();
  });

  it("stop after five in an hour, and the last one still lets the owner in", async () => {
    const email = "flooded@example.com";
    await signUp({ email });
    const again = await flood(async () => callAuth("/send-verification-email", { email, callbackURL: "/login" }));
    await flood(async () => signIn({ email }));
    const known = await flood(async () => askForPassword("Flooded@Example.com"));
    const unknown = await flood(async () => askForPassword("nobody@example.com"));
    const newPassword = "from the mailbox";
    const chosen = await callAuth("/reset-password", { token: await resetToken(), newPassword });
    const signedIn = await signIn({ email, password: newPassword });

    expect([again.size, known]).toStrictEqual([1, unknown]);
    expect(subjects()).toStrictEqual([
      ...Array.from({ length: 3 }, () => "Verify your email"),
      ...Array.from({ length: 2 }, () => "Choose a password to finish creating your account"),
      "Your account is ready",
    ]);
    expect([chosen.status, signedIn.status]).toStrictEqual([200, 200]);
  });

  it("leave room for a password link, however often someone signs up with the address", async () => {
    const email = "member@example.com";
    await newUser(email);
    await flood(async () => signUp({ email }));
    await eventually(() => expect(lastEmail()?.subject).toBe("You already have an account"));
    await askForPassword(email);

    expect(lastEmail()?.subject).toBe("Reset your password");
    expect(subjects()).toHaveLength(4);
  });

  it("only count if they were sent", async () => {
    const email = "unlucky@example.com";
    await newUser(email);
    vi.mocked(sendEmail).mockRejectedValue(new Error("The email service is down."));
    await flood(async () => askForPassword(email));
    vi.mocked(sendEmail).mockReset();
    await askForPassword(email);

    expect(subjects()).toStrictEqual(["Reset your password"]);
  });

  it("can't bring their reader to another page than the one to choose a password", async () => {
    const answer = await callAuth("/request-password-reset", { email: "member@example.com", redirectTo: "/login" });

    expect(answer.status).toBe(400);
  });
});
