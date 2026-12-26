import { sql } from "kysely";
import { describe, expect, it, vi } from "vitest";

import { currentUser } from "../../../../server/auth.ts";
import type { sendEmail } from "../../../../server/email.ts";
import { checkPassword } from "../../../../server/passwords.ts";
import {
  askForPassword,
  callAuth,
  cookieFrom,
  newUser,
  signIn,
  signUp,
  tempAccounts,
} from "../../../../test/accounts.ts";
import { change, save } from "../../../../test/fables.ts";
import { resetToken } from "../../../../test/mailbox.ts";
import { overlap } from "../../../../test/overlap.ts";
import { idOf } from "../../../../test/people.ts";

vi.mock(import("../../../../server/email.ts"), () => ({
  canSendEmail: () => true,
  sendEmail: vi.fn<typeof sendEmail>(),
}));

vi.mock(import("../../../../server/passwords.ts"), async (load) => {
  const passwords = await load();
  return { ...passwords, checkPassword: vi.fn<typeof passwords.checkPassword>(passwords.checkPassword) };
});

tempAccounts();

describe("a password that was just reset", () => {
  it("can't be replaced with an older link", async () => {
    const email = "two-links@example.com";
    await newUser(email);
    await callAuth("/request-password-reset", { email, redirectTo: "/reset-password" });
    const older = await resetToken();
    await callAuth("/request-password-reset", { email, redirectTo: "/reset-password" });
    const newer = await resetToken();
    const changed = await callAuth("/reset-password", { token: newer, newPassword: "from the newer link" });
    const again = await callAuth("/reset-password", { token: older, newPassword: "from the older link" });

    expect(older).not.toBe(newer);
    expect([changed.status, again.status]).toStrictEqual([200, 400]);
  });

  it("is the only one, also when two links are used at the same moment", async () => {
    const email = "both-links@example.com";
    const passwords = ["from the first link", "from the second link"];
    await signUp({ email });
    await askForPassword(email);
    const first = await resetToken();
    await askForPassword(email);
    const tokens = [first, await resetToken()];
    const answers = await Promise.all(
      tokens.map(async (token, index) => callAuth("/reset-password", { token, newPassword: passwords[index] })),
    );
    const signedIn = await Promise.all(passwords.map(async (password) => signIn({ email, password })));

    expect(answers.map(({ status }) => status).toSorted((x, y) => x - y)).toStrictEqual([200, 400]);
    expect(signedIn.map(({ ok }) => ok)).toStrictEqual(answers.map(({ ok }) => ok));
  });
});

describe("a reset while someone with the old password keeps saving", () => {
  it("only waits for the save that is under way", async () => {
    const email = "busy-thief@example.com";
    const thief = await newUser(email);
    const id = await save(thief);
    await askForPassword(email);
    const token = await resetToken();
    const [saves, reset] = await overlap(
      sql`SELECT FROM fables WHERE id = ${id} FOR UPDATE`,
      async () => Promise.all(["One", "Two", "Three"].map(async (title) => change(thief, id, { title }))),
      async () => callAuth("/reset-password", { token, newPassword: "the owner's new one" }),
    );

    const saved = saves.filter(({ ok }) => ok);
    const signedOutOrTooLate = saves.filter(({ status }) => [401, 409].includes(status));

    expect(reset.status).toBe(200);
    expect([saved.length, signedOutOrTooLate.length]).toStrictEqual([1, 2]);
  });
});

describe("a password that is replaced while someone signs in with it", () => {
  it("doesn't let them in", async () => {
    const email = "overtaken@example.com";
    await newUser(email);
    await callAuth("/request-password-reset", { email, redirectTo: "/reset-password" });
    const token = await resetToken();
    vi.mocked(checkPassword).mockImplementationOnce(async () => {
      await callAuth("/reset-password", { token, newPassword: "the owner's new one" });
      return true;
    });
    const overtaken = await signIn({ email });
    const owner = await signIn({ email, password: "the owner's new one" });

    expect([overtaken.status, owner.status]).toStrictEqual([401, 200]);
    await expect(currentUser(new Headers({ cookie: cookieFrom(overtaken), host: "localhost" }))).resolves.toBeNull();
  });

  it("doesn't let them in before the new password is saved either", async () => {
    const email = "overlapping@example.com";
    await newUser(email);
    await askForPassword(email);
    const token = await resetToken();
    const oldPassword = sql`SELECT FROM accounts WHERE "userId" = ${await idOf(email)} FOR UPDATE`;
    const [reset, late] = await overlap(
      oldPassword,
      async () => callAuth("/reset-password", { token, newPassword: "the owner's new one" }),
      async () => signIn({ email }),
    );

    expect([reset.status, late.status]).toStrictEqual([200, 401]);
    await expect(currentUser(new Headers({ cookie: cookieFrom(late), host: "localhost" }))).resolves.toBeNull();
  });
});
