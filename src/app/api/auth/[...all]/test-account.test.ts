import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { emailFor } from "../../../../lib/test-account.ts";
import { currentUser } from "../../../../server/auth.ts";
import { closeDatabases } from "../../../../server/db.ts";
import { findTestAccount } from "../../../../server/test-account.ts";
import { cookieFrom, signIn, tempAccounts } from "../../../../test/accounts.ts";

const EMAIL = "dev@floorfable.test";
const DEV = { email: EMAIL, password: "dev" };

tempAccounts();

async function restart(mode: string, setting = "") {
  await closeDatabases();
  vi.stubEnv("NODE_ENV", mode);
  vi.stubEnv("FLOORFABLE_TEST_ACCOUNT", setting);
}

async function userWith(cookie: string) {
  return currentUser(new Headers({ cookie, host: "localhost" }));
}

describe("the test account", () => {
  beforeEach(async () => {
    vi.stubEnv("BETTER_AUTH_URL", "http://localhost");
    vi.stubEnv("BETTER_AUTH_SECRET", "a".repeat(32));
    await restart("development");
  });

  afterEach(async () => {
    await restart("test");
  });

  it("signs in with dev and dev in development", async () => {
    const email = emailFor(" Dev ", findTestAccount());
    const response = await signIn({ email, password: "dev" });

    expect(response.status).toBe(200);
    await expect(userWith(cookieFrom(response))).resolves.toMatchObject({ email: EMAIL });
  });

  it("stays the same person after a restart", async () => {
    const cookie = cookieFrom(await signIn(DEV));
    const before = await userWith(cookie);
    await restart("development");

    await expect(userWith(cookie)).resolves.toStrictEqual(before);
    await expect(signIn(DEV)).resolves.toMatchObject({ status: 200 });
  });

  it.each([
    ["production", ""],
    ["production", "on"],
    ["development", "off"],
    ["test", ""],
  ])("is shut out in %s with the setting '%s', even with a database from development", async (mode, setting) => {
    const cookie = cookieFrom(await signIn(DEV));

    await expect(userWith(cookie)).resolves.not.toBeNull();

    await restart(mode, setting);

    expect(findTestAccount()).toBeNull();
    await expect(userWith(cookie)).resolves.toBeNull();
    await expect(signIn(DEV)).resolves.toMatchObject({ status: 401 });
  });
});

describe("the email someone types", () => {
  it("is left alone without a test account", () => {
    expect(emailFor("dev", null)).toBe("dev");
  });
});
