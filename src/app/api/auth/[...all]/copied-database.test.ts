import { sql } from "kysely";
import { describe, expect, it, vi } from "vitest";

import { currentDatabase } from "../../../../server/current-database.ts";
import type { sendEmail } from "../../../../server/email.ts";
import { noUsableSecrets } from "../../../../server/migrations/no-usable-secrets.ts";
import { askForPassword, callAuth, newUser, tempAccounts } from "../../../../test/accounts.ts";
import { offerGitHub, signInWithGitHub } from "../../../../test/fake-github.ts";
import { resetToken } from "../../../../test/mailbox.ts";

vi.mock(import("../../../../server/email.ts"), () => ({
  canSendEmail: () => true,
  sendEmail: vi.fn<typeof sendEmail>(),
}));

const LONG_BROWSER = "browser".repeat(1000);
const NO_KEYS = { accessToken: null, refreshToken: null, idToken: null };

tempAccounts();
offerGitHub();

describe("a copy of the database", () => {
  it("holds no link for a new password, no keys from GitHub and no long browser names", async () => {
    const email = "copied@example.com";
    await signInWithGitHub(email);
    await signInWithGitHub(email);
    await askForPassword(email);
    const token = await resetToken();
    const database = currentDatabase();
    const links = await database.selectFrom("verifications").select("identifier").execute();
    const keys = await database.selectFrom("accounts").select(["accessToken", "refreshToken", "idToken"]).execute();
    await callAuth("/reset-password", { token, newPassword: "a brand new one" });
    await callAuth("/sign-in/email", { email, password: "a brand new one" }, { "user-agent": LONG_BROWSER });
    const sessions = await database.selectFrom("sessions").select("userAgent").execute();

    expect(links.length).toBeGreaterThan(0);
    expect(JSON.stringify(links)).not.toContain(token);
    expect(keys).toStrictEqual([NO_KEYS]);
    expect(sessions).toStrictEqual([{ userAgent: LONG_BROWSER.slice(0, 300) }]);
  });

  it("loses what it held before, while links that were already sent still work", async () => {
    const email = "earlier@example.com";
    await newUser(email);
    const database = currentDatabase();
    const { id } = await database.selectFrom("users").select("id").where("email", "=", email).executeTakeFirstOrThrow();
    await database
      .insertInto("verifications")
      .values({ id: "sent", identifier: "reset-password:sent", value: id, expiresAt: new Date("2999-01-01") })
      .execute();
    await database.updateTable("accounts").set({ idToken: "key" }).where("userId", "=", id).execute();
    await sql.raw(noUsableSecrets.sql).execute(database);
    const saved = await database.selectFrom("verifications").select("identifier").where("id", "=", "sent").execute();
    const account = await database.selectFrom("accounts").select("idToken").where("userId", "=", id).execute();
    const chosen = await callAuth("/reset-password", { token: "sent", newPassword: "a brand new one" });

    expect(JSON.stringify(saved)).not.toContain("reset-password");
    expect(account).toStrictEqual([{ idToken: null }]);
    expect(chosen.status).toBe(200);
  });
});
