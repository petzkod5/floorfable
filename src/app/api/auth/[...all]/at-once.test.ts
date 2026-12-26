import { sql } from "kysely";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { currentDatabase, leaveTransaction, transact } from "../../../../server/current-database.ts";
import { sendEmail } from "../../../../server/email.ts";
import { holdJoining } from "../../../../server/locks.ts";
import {
  askForPassword,
  callAuth,
  cookieFrom,
  newUser,
  setNewAccounts,
  shapeOf,
  signIn,
  signUp,
  tempAccounts,
} from "../../../../test/accounts.ts";
import { offerGitHub, signInWithGitHub } from "../../../../test/fake-github.ts";
import { cancelInvite, invite, offerInvites } from "../../../../test/invites.ts";
import { follow, lastEmail, linkInEmail, resetToken } from "../../../../test/mailbox.ts";
import { overlap } from "../../../../test/overlap.ts";
import { actionsAbout, offerPeople, OTHER_BOSS, turnSignIn } from "../../../../test/people.ts";

vi.mock(import("../../../../server/email.ts"), () => ({
  canSendEmail: () => true,
  sendEmail: vi.fn<typeof sendEmail>(),
}));

const STRANGER = "chosen by a stranger";

tempAccounts();
offerGitHub();
offerInvites();
offerPeople();

async function joinWith(cookie: string, email: string) {
  const signedUp = await signUp({ email, cookie });
  const link = linkInEmail();
  return async () => {
    const opened = await follow(link, cookieFrom(signedUp));
    return opened.headers.get("location");
  };
}

function rowOf(table: "users" | "invites", email: string) {
  return sql`SELECT FROM ${sql.table(table)} WHERE email = ${email} FOR UPDATE`;
}

async function findInvite(email: string) {
  return currentDatabase()
    .selectFrom("invites")
    .select(["id", "outcome", "account_id"])
    .where("email", "=", email)
    .executeTakeFirstOrThrow();
}

async function confirmedAccounts(name: string) {
  const people = await currentDatabase()
    .selectFrom("users")
    .select("emailVerified")
    .where("email", "like", `${name}%`)
    .execute();
  return people.map(({ emailVerified }) => emailVerified);
}

describe("two things at the same moment", () => {
  beforeEach(async () => {
    vi.mocked(sendEmail).mockClear();
    await setNewAccounts("invited");
  });

  it("use up an invite only if nobody cancels it first, and the audit log only has what happened", async () => {
    const used = await joinWith(await invite("used@example.com"), "used-person@example.com");
    const { id } = await findInvite("used@example.com");
    const [joined, tooLate] = await overlap(rowOf("invites", "used@example.com"), used, async () => cancelInvite(id));
    const ended = await joinWith(await invite("ended@example.com"), "ended-person@example.com");
    const other = await findInvite("ended@example.com");
    const [cancelled, refused] = await overlap(
      rowOf("invites", "ended@example.com"),
      async () => cancelInvite(other.id),
      ended,
    );

    expect([joined, tooLate.status]).toStrictEqual(["/login", 409]);
    expect([cancelled.status, refused]).toStrictEqual([204, "/login?error=INVITE_CANCELLED"]);
    await expect(findInvite("used@example.com")).resolves.toMatchObject({ outcome: "used" });
    await expect(findInvite("ended@example.com")).resolves.toMatchObject({ outcome: "cancelled" });
    await expect(actionsAbout("used@example.com")).resolves.toStrictEqual(["sent-invite"]);
    await expect(actionsAbout("ended@example.com")).resolves.toStrictEqual(["sent-invite", "cancelled-invite"]);
  });

  it("don't let someone in with an invite that is moving to another address", async () => {
    const cookie = await invite("moving@example.com");
    const confirm = await joinWith(cookie, "moving-first@example.com");
    const [moved, place] = await overlap(
      rowOf("invites", "moving@example.com"),
      async () => signUp({ email: "moving-second@example.com", cookie }),
      confirm,
    );

    expect([moved.status, place]).toStrictEqual([200, "/login?error=INVALID_TOKEN"]);
    await expect(findInvite("moving@example.com")).resolves.toMatchObject({ outcome: null });
    await expect(confirmedAccounts("moving-")).resolves.toStrictEqual([false]);
  });

  it("only turn sign-in off once whoever is joining has joined, and nobody joins after that", async () => {
    const early = await joinWith(await invite("early@example.com"), "early-person@example.com");
    const late = await joinWith(await invite("late@example.com"), "late-person@example.com");
    const [joined] = await overlap(rowOf("invites", "early@example.com"), early, async () => turnSignIn("off"));
    const refused = await late();
    await turnSignIn("on");

    expect([joined, refused]).toStrictEqual(["/login", "/login?error=PAUSED"]);
  });

  it("don't use an invite of an account that has just gone to someone else", async () => {
    const [first, second] = [await invite("kept@example.com"), await invite("shared@example.com")];
    const owner = "shared-owner@example.com";
    await signUp({ email: owner, cookie: first });
    await signUp({ email: owner, cookie: second });
    await askForPassword(owner);
    const token = await resetToken();
    const [moved, chosen] = await overlap(
      rowOf("invites", "shared@example.com"),
      async () => signUp({ email: "shared-other@example.com", cookie: second }),
      async () => callAuth("/reset-password", { token, newPassword: "from the mailbox" }),
    );

    expect([moved.status, chosen.status]).toStrictEqual([200, 200]);
    await expect(findInvite("kept@example.com")).resolves.toMatchObject({ outcome: "used" });
    await expect(findInvite("shared@example.com")).resolves.toMatchObject({ outcome: null });
  });

  it("leave one account of many that are tried with the same invite", async () => {
    const cookie = await invite("many@example.com");
    const emails = ["a", "b", "c", "d", "e", "f"].map((name) => `many-${name}@example.com`);
    const answers = await Promise.all(emails.map(async (email) => signUp({ email, cookie })));

    expect(answers.map(({ status }) => status)).toStrictEqual(emails.map(() => 200));
    await expect(confirmedAccounts("many-")).resolves.toStrictEqual([false]);
  });

  it("leave an account and its password alone when it's confirmed during a second sign-up", async () => {
    await setNewAccounts("open");
    const email = "contested@example.com";
    const confirm = await joinWith("", email);
    const [place, second] = await overlap(rowOf("users", email), confirm, async () =>
      signUp({ email, password: STRANGER }),
    );
    const [owner, stranger] = [await signIn({ email }), await signIn({ email, password: STRANGER })];

    expect([place, second.status, owner.status, stranger.status]).toStrictEqual(["/login", 200, 200, 401]);
    expect(lastEmail()?.subject).toBe("You already have an account");
  });

  it("look the same for a new address and a taken one, and make one account", async () => {
    await setNewAccounts("open");
    await newUser("taken@example.com");
    const emails = ["free", "taken", "free", "taken", "free", "taken"].map((name) => `${name}@example.com`);
    const answers = await Promise.all(emails.map(async (email) => shapeOf(await signUp({ email }))));

    expect(new Set(answers).size).toBe(1);
    await expect(confirmedAccounts("free@")).resolves.toStrictEqual([false]);
  });
});

describe("asking for a new password", () => {
  it("never waits for others who use the address, whoever has it", async () => {
    await setNewAccounts("open");
    await newUser("member@example.com");
    await signUp({ email: "unconfirmed@example.com" });
    const emails = ["member@example.com", "unconfirmed@example.com", "nobody@example.com", OTHER_BOSS];
    const answers = await Promise.all(
      emails.map(async (email) =>
        transact(async () => {
          await holdJoining({ email, inviteId: null });
          return leaveTransaction(async () => shapeOf(await askForPassword(email)));
        }),
      ),
    );

    expect(new Set(answers).size).toBe(1);
    expect(answers[0]).toContain("200");
  });
});

describe("an account that can't be saved in the end", () => {
  it("leaves its invite unused", async () => {
    await setNewAccounts("invited");
    const cookie = await invite("unlucky@example.com");
    await sql`ALTER TABLE accounts ADD CONSTRAINT nobody CHECK ("providerId" = '') NOT VALID`.execute(
      currentDatabase(),
    );
    const byGitHub = await signInWithGitHub("unlucky-github@example.com", { cookie });
    const byEmail = await signUp({ email: "unlucky-email@example.com", cookie });
    const invited = await findInvite("unlucky@example.com");
    await sql`ALTER TABLE accounts DROP CONSTRAINT nobody`.execute(currentDatabase());
    const again = await signInWithGitHub("unlucky-github@example.com", { cookie });

    expect([byGitHub.user, byEmail.status]).toStrictEqual([null, 500]);
    expect(invited).toMatchObject({ outcome: null, account_id: null });
    expect(again.user?.email).toBe("unlucky-github@example.com");
  });
});
