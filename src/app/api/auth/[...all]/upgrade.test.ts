import { describe, expect, it } from "vitest";

import { currentUser } from "../../../../server/auth.ts";
import { db } from "../../../../server/db.ts";
import { newUser, tempAccounts } from "../../../../test/accounts.ts";
import { goBackToVersion } from "../../../../test/older-database.ts";

tempAccounts();

async function userWith({ cookie }: { cookie: string }) {
  return currentUser(new Headers({ cookie, host: "localhost" }));
}

describe("upgrading a database from before emails had to be confirmed", () => {
  it("ends the sessions of unconfirmed accounts for good, and no others", async () => {
    const confirmed = await newUser("confirmed@example.com");
    const legacy = await newUser("legacy@example.com");
    const before = await db();
    before.exec("UPDATE users SET emailVerified = 0 WHERE email = 'legacy@example.com'");
    await goBackToVersion(2);
    const after = await db();
    after.exec("UPDATE users SET emailVerified = 1");

    await expect(userWith(confirmed)).resolves.toMatchObject({ email: "confirmed@example.com" });
    await expect(userWith(legacy)).resolves.toBeNull();
  });
});
