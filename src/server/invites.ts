import { randomUUID } from "node:crypto";

import type { Selectable, SelectQueryBuilder } from "kysely";

import { INVITE_LASTS_MS, stateOfInvite } from "../lib/access-rules.ts";
import type { Invite } from "../lib/invites.ts";
import { currentDatabase } from "./current-database.ts";
import type { Tables } from "./tables.ts";

type Account = { id: string | null; isNew: boolean };
type InviteRow = Selectable<Tables["invites"]> & { hasAccount: boolean; usedBy: string | null };

export async function findInvite(id: string): Promise<Invite | null> {
  const row = await selectInvites().where("invites.id", "=", id).executeTakeFirst();
  return row ? toInvite(row) : null;
}

export async function listInvites(): Promise<Invite[]> {
  const rows = await selectInvites()
    .where("outcome", "is distinct from", "replaced")
    .orderBy("sent_at", "desc")
    .execute();
  return rows.map((row) => toInvite(row));
}

export async function findSavedInvite(accountId: string): Promise<Invite | null> {
  const rows = await selectInvites()
    .where((eb) => eb.or([eb("account_id", "=", accountId), eb("offered_to", "=", accountId)]))
    .orderBy("expires_at", "desc")
    .execute();
  const saved = rows.map((row) => toInvite(row));
  return saved.find(({ state }) => state === "waiting") ?? saved[0] ?? null;
}

export async function replaceUnusedInvite(email: string): Promise<boolean> {
  const { numUpdatedRows } = await currentDatabase()
    .updateTable("invites")
    .set({ outcome: "replaced" })
    .where("email", "=", email)
    .where((eb) => eb.or([eb("outcome", "is", null), eb("outcome", "=", "cancelled")]))
    .executeTakeFirstOrThrow();
  return numUpdatedRows > 0n;
}

export async function endInvite(id: string): Promise<boolean> {
  const { numUpdatedRows } = await currentDatabase()
    .updateTable("invites")
    .set({ outcome: "cancelled" })
    .where("id", "=", id)
    .where("outcome", "is", null)
    .executeTakeFirstOrThrow();
  return numUpdatedRows === 1n;
}

export async function addInvite(email: string, sentBy: string): Promise<Invite> {
  const id = randomUUID();
  const now = Date.now();
  await currentDatabase()
    .insertInto("invites")
    .values({ id, email, sent_by: sentBy, sent_at: new Date(now), expires_at: new Date(now + INVITE_LASTS_MS) })
    .execute();
  return toInvite(await selectInvites().where("invites.id", "=", id).executeTakeFirstOrThrow());
}

export async function noteFailedEmail(id: string): Promise<void> {
  await currentDatabase().updateTable("invites").set({ email_failed: true }).where("id", "=", id).execute();
}

export async function saveInvite(inviteId: string, { id: accountId, isNew }: Account): Promise<void> {
  await dropAccountMadeWith(inviteId, accountId);
  await currentDatabase()
    .updateTable("invites")
    .set(({ eb }) => ({
      made_account: eb
        .case()
        .when("account_id", "is not distinct from", accountId)
        .then(eb.ref("made_account"))
        .else(isNew)
        .end(),
      account_id: accountId,
      offered_to: null,
    }))
    .where("id", "=", inviteId)
    .where("outcome", "is", null)
    .execute();
}

export async function shareAccount(accountId: string, inviteId: string | null): Promise<void> {
  await currentDatabase()
    .updateTable("invites")
    .set({ made_account: false })
    .where("account_id", "=", accountId)
    .where("id", "is distinct from", inviteId)
    .execute();
}

export async function offerInvite(inviteId: string, accountId: string | null): Promise<void> {
  await currentDatabase()
    .updateTable("invites")
    .set({ offered_to: accountId })
    .where("id", "=", inviteId)
    .where("outcome", "is", null)
    .execute();
}

export async function spendInvite(inviteId: string, accountId: string): Promise<boolean> {
  await dropAccountMadeWith(inviteId, accountId);
  const { numUpdatedRows } = await currentDatabase()
    .updateTable("invites")
    .set({ outcome: "used", account_id: accountId })
    .where("id", "=", inviteId)
    .where("outcome", "is", null)
    .where("expires_at", ">", new Date())
    .executeTakeFirstOrThrow();
  return numUpdatedRows === 1n;
}

async function dropAccountMadeWith(inviteId: string, keptAccountId: string | null): Promise<void> {
  const database = currentDatabase();
  const made = database
    .selectFrom("invites")
    .select("account_id")
    .where("id", "=", inviteId)
    .where("made_account", "=", true)
    .where("outcome", "is", null);
  await database
    .deleteFrom("users")
    .where("emailVerified", "=", false)
    .where("id", "is distinct from", keptAccountId)
    .where("id", "=", made)
    .execute();
}

function selectInvites(): SelectQueryBuilder<Tables, "invites", InviteRow> {
  return currentDatabase()
    .selectFrom("invites")
    .selectAll("invites")
    .select((eb) =>
      eb
        .exists(
          eb
            .selectFrom("users")
            .select("users.id")
            .whereRef("users.email", "=", "invites.email")
            .where("users.emailVerified", "=", true),
        )
        .$castTo<boolean>()
        .as("hasAccount"),
    )
    .select((eb) =>
      eb
        .selectFrom("users")
        .select("users.email")
        .whereRef("users.id", "=", "invites.account_id")
        .whereRef("users.email", "<>", "invites.email")
        .where("invites.outcome", "=", "used")
        .as("usedBy"),
    );
}

function toInvite({ sent_by, sent_at, expires_at, outcome, email_failed, ...row }: InviteRow): Invite {
  const { id, email, hasAccount, usedBy } = row;
  const expiresAt = expires_at.getTime();
  const state = stateOfInvite({ outcome, expiresAt }, Date.now());
  return {
    id,
    email,
    sentBy: sent_by,
    sentAt: sent_at.getTime(),
    expiresAt,
    state,
    hasAccount,
    hasFailedEmail: email_failed,
    usedBy,
  };
}
