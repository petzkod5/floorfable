import { describe, expect, it, vi } from "vitest";

import { describeEntry } from "../../../../lib/audit.ts";
import { readAuditLog } from "../../../../server/audit-log.ts";
import { currentDatabase } from "../../../../server/current-database.ts";
import type { sendEmail } from "../../../../server/email.ts";
import { listInvites } from "../../../../server/invites.ts";
import { listPeople } from "../../../../server/managed-people.ts";
import { cookieFrom, setNewAccounts, signUp, tempAccounts } from "../../../../test/accounts.ts";
import { offerGitHub, signInWithGitHub } from "../../../../test/fake-github.ts";
import { invite, offerInvites } from "../../../../test/invites.ts";
import { follow, linkInEmail } from "../../../../test/mailbox.ts";

vi.mock(import("../../../../server/email.ts"), () => ({
  canSendEmail: () => true,
  sendEmail: vi.fn<typeof sendEmail>(),
}));

tempAccounts();
offerGitHub();
offerInvites();

describe("an invite that was used", () => {
  it("shows which other address used an invite, also in the audit log once that account is deleted", async () => {
    await setNewAccounts("invited");
    const signedUp = await signUp({ email: "by-email@example.com", cookie: await invite("friend@example.com") });
    await follow(linkInEmail(), cookieFrom(signedUp));
    await signInWithGitHub("by-github@example.com", { cookie: await invite("colleague@example.com") });
    await signInWithGitHub("same@example.com", { cookie: await invite("same@example.com") });
    const invites = await listInvites();
    const people = await listPeople();
    await currentDatabase().deleteFrom("users").where("email", "like", "by-%").execute();
    const { entries } = await readAuditLog({ group: "people" });

    expect(Object.fromEntries(invites.map(({ email, usedBy }) => [email, usedBy]))).toStrictEqual({
      "friend@example.com": "by-email@example.com",
      "colleague@example.com": "by-github@example.com",
      "same@example.com": null,
    });
    expect(people.find(({ email }) => email === "by-email@example.com")).toMatchObject({
      invitedBy: "boss@example.com",
      invitedAs: "friend@example.com",
    });
    expect(entries.slice(1, 3).map((entry) => `${entry.admin} ${describeEntry(entry)}`)).toStrictEqual([
      "by-github@example.com joined with the invite to colleague@example.com, sent by boss@example.com",
      "by-email@example.com joined with the invite to friend@example.com, sent by boss@example.com",
    ]);
  });
});
