import { setTimeout as pause } from "node:timers/promises";

import { describe, expect, it, vi } from "vitest";

import { currentDatabase } from "../../../../server/current-database.ts";
import type { sendEmail } from "../../../../server/email.ts";
import { checkPassword, hashPassword } from "../../../../server/passwords.ts";
import { askForPassword, callAuth, newUser, shapeOf, signIn, signUp, tempAccounts } from "../../../../test/accounts.ts";
import { invite, offerInvites } from "../../../../test/invites.ts";
import { resetToken } from "../../../../test/mailbox.ts";
import { POST } from "./route.ts";

const GUESS = "a stranger's guess";
const MORE_THAN_FIT = 103;
const guessing = vi.hoisted(() => Promise.withResolvers<string>());

vi.mock(import("../../../../server/email.ts"), () => ({
  canSendEmail: () => true,
  sendEmail: vi.fn<typeof sendEmail>(),
}));

vi.mock(import("../../../../server/passwords.ts"), async (load) => {
  const passwords = await load();
  return {
    checkPassword: vi.fn<typeof checkPassword>(passwords.checkPassword),
    hashPassword: vi.fn<typeof hashPassword>(async (password) =>
      password === GUESS ? guessing.promise : passwords.hashPassword(password),
    ),
  };
});

tempAccounts();
offerInvites();

async function countTries() {
  return currentDatabase().selectFrom("password_tries").select("count").where("kind", "=", "password").execute();
}

describe("a password that couldn't be checked", () => {
  it("doesn't count as a wrong one", async () => {
    const email = "unchecked@example.com";
    await newUser(email);
    vi.mocked(checkPassword).mockRejectedValueOnce(new Error("There was no memory left."));
    const { status } = await signIn({ email });

    expect(status).toBe(503);
    await expect(countTries()).resolves.toStrictEqual([{ count: 0 }]);
  });
});

describe("when more passwords are tried than fit in the line", () => {
  it("everyone else gets the same answer, and only people with a link go on", async () => {
    const [invited, email] = [await invite("invited@example.com"), "taken@example.com"];
    await newUser(email);
    await askForPassword(email);
    const token = await resetToken();
    vi.mocked(hashPassword).mockClear();
    const guesses = Array.from({ length: MORE_THAN_FIT }, async (_, index) =>
      signIn({ email: `guess${index}@example.com`, password: GUESS }),
    );
    const first = await Promise.race(guesses);
    const atOnce = vi.mocked(hashPassword).mock.calls.length;
    const refused = [
      await signIn({ email }),
      await signIn({ email: "free@example.com" }),
      await signIn({ email: "boss@example.com" }),
    ];
    const stranger = await signUp({ email: "stranger@example.com" });
    const guest = await signUp({ email: "guest@example.com", cookie: invited });
    const reset = await callAuth("/reset-password", { token, newPassword: "set from the mailbox" });
    guessing.resolve("");
    const guessed = await Promise.all(guesses);
    const owner = await signIn({ email, password: "set from the mailbox" });
    const tries = await countTries();
    const answers = await Promise.all(refused.map(async (answer) => shapeOf(answer)));

    expect([first.status, atOnce, stranger.status]).toStrictEqual([503, 2, 503]);
    expect(new Set(answers).size).toBe(1);
    expect(answers[0]).toContain("BUSY");
    expect([guest.status, reset.status, owner.status]).toStrictEqual([200, 200, 200]);
    expect(guessed.filter(({ status }) => status === 401)).toHaveLength(MORE_THAN_FIT - 1);
    expect(tries.filter(({ count }) => count > 0)).toHaveLength(MORE_THAN_FIT - 1);
  });
});

describe("a sign-up that had to wait in line", () => {
  it("still hides how long the database takes, which depends on the address", async () => {
    vi.mocked(hashPassword).mockImplementationOnce(async () => pause(400, "hashed late"));
    const body = JSON.stringify({ email: "waited@example.com", password: "correct horse battery", name: "Tester" });
    const headers = { "content-type": "application/json", origin: "http://localhost" };
    const request = new Request("http://localhost/api/auth/sign-up/email", { method: "POST", headers, body });
    const started = performance.now();
    const { status } = await POST(request);

    expect(status).toBe(200);
    expect(performance.now() - started).toBeGreaterThan(690);
  });
});
