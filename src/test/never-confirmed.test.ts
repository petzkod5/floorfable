import { describe, expect, it, vi } from "vitest";

import { currentDatabase } from "../server/current-database.ts";
import type { sendEmail } from "../server/email.ts";
import { inviteLink } from "../server/invite-link.ts";
import { addInvite } from "../server/invites.ts";
import { callAuth, cookieFrom, newUser, signIn, signUp, tempAccounts } from "./accounts.ts";
import { cleanAfter, letTimePass } from "./cleaning.ts";
import { openInvite } from "./invites.ts";
import { follow, linkInEmail } from "./mailbox.ts";

vi.mock(import("../server/email.ts"), () => ({
  canSendEmail: () => true,
  sendEmail: vi.fn<typeof sendEmail>(),
}));

tempAccounts();

async function whoIsLeft(): Promise<string[]> {
  const people = await currentDatabase().selectFrom("users").select("email").orderBy("email").execute();
  return people.map(({ email }) => email.replace("@example.com", ""));
}

describe("an account that was never confirmed", () => {
  it("goes 30 days after the last sign-up for its address, with everything about signing in that ran out", async () => {
    await newUser("confirmed@example.com");
    await signUp({ email: "again@example.com" });
    await signUp({ email: "once@example.com" });
    await cleanAfter("29 days");
    await signUp({ email: "again@example.com" });
    await cleanAfter("2 days");

    await expect(whoIsLeft()).resolves.toStrictEqual(["again", "confirmed"]);

    await cleanAfter("29 days");
    const left = await Promise.all(
      (["sessions", "verifications", "password_tries"] as const).map(async (table) =>
        currentDatabase().selectFrom(table).selectAll().execute(),
      ),
    );

    await expect(whoIsLeft()).resolves.toStrictEqual(["confirmed"]);
    expect(left.flat()).toStrictEqual([]);
  });

  it("stays while a link or an invite for it still works", async () => {
    await signUp({ email: "late@example.com" });
    await signUp({ email: "invited@example.com" });
    await letTimePass("30 days");
    const { id } = await addInvite("friend@example.com", "owner@example.com");
    const cookie = await openInvite(await inviteLink(id, new Headers()));
    await callAuth(
      "/request-password-reset",
      { email: "invited@example.com", redirectTo: "/reset-password" },
      { cookie },
    );
    const tried = await signIn({ email: "late@example.com" });
    await cleanAfter("59 minutes");
    const { headers } = await follow(linkInEmail(), cookieFrom(tried));

    expect([tried.status, headers.get("location")]).toStrictEqual([403, "/"]);
    await expect(whoIsLeft()).resolves.toContain("late");

    await cleanAfter("2 hours");

    await expect(whoIsLeft()).resolves.toContain("invited");

    await cleanAfter("1 day");

    await expect(whoIsLeft()).resolves.not.toContain("invited");
  });
});
