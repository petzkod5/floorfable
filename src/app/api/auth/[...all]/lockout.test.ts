import { describe, expect, it } from "vitest";

import { closeDatabases } from "../../../../server/current-database.ts";
import { startEmail, startPasswordTry } from "../../../../server/lockout.ts";
import { tempAccounts, tryPasswords } from "../../../../test/accounts.ts";

const START = 1_000_000;
const MINUTE = 60_000;

tempAccounts();

describe("password tries", () => {
  it("lock for the full time, counted from the last one", async () => {
    await tryPasswords("slow@example.com", 1, START);
    await tryPasswords("slow@example.com", 9, START + 14 * MINUTE);

    await expect(startPasswordTry("slow@example.com", START + 28 * MINUTE)).resolves.toBe(false);
    await expect(startPasswordTry("slow@example.com", START + 29 * MINUTE)).resolves.toBe(true);
  });

  it("are counted for the person, however the email is written", async () => {
    await tryPasswords("Case@Example.com", 10, START);

    await expect(startPasswordTry("case@example.com", START)).resolves.toBe(false);
  });

  it("survive a restart", async () => {
    await tryPasswords("restart@example.com", 10, START);
    await closeDatabases();

    await expect(startPasswordTry("restart@example.com", START)).resolves.toBe(false);
  });
});

describe("emails to one address", () => {
  it("count for an hour, even if passwords are tried meanwhile", async () => {
    const email = "mailbox@example.com";
    await startEmail(email, 1, START);
    await startPasswordTry("someone@example.com", START + 59 * MINUTE);

    await expect(startEmail(email, 1, START + 59 * MINUTE)).resolves.toBe(false);
    await expect(startEmail(email, 1, START + 60 * MINUTE)).resolves.toBe(true);
  });
});
