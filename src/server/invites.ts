import { randomUUID } from "node:crypto";
import type { DatabaseSync } from "node:sqlite";

import { z } from "zod";

import { INVITE_LASTS_MS, inviteOutcomeSchema, stateOfInvite } from "../lib/access-rules.ts";
import type { Invite } from "../lib/invites.ts";

type Account = { id: string | null; isNew: boolean };

const COLUMNS = `id, email, sent_by AS sentBy, sent_at AS sentAt, expires_at AS expiresAt, outcome,
  EXISTS (SELECT 1 FROM users WHERE users.email = invites.email AND emailVerified = 1) AS hasAccount`;

const inviteRowSchema = z
  .object({
    id: z.string(),
    email: z.string(),
    sentBy: z.string(),
    sentAt: z.number(),
    expiresAt: z.number(),
    outcome: inviteOutcomeSchema.nullable(),
    hasAccount: z.number(),
  })
  .transform(({ outcome, hasAccount, ...invite }): Invite => ({
    ...invite,
    hasAccount: hasAccount === 1,
    state: stateOfInvite({ outcome, expiresAt: invite.expiresAt }, Date.now()),
  }));

export function findInvite(database: DatabaseSync, id: string): Invite | null {
  const row = database.prepare(`SELECT ${COLUMNS} FROM invites WHERE id = ?`).get(id);
  return row ? inviteRowSchema.parse(row) : null;
}

export function listInvites(database: DatabaseSync): Invite[] {
  const rows = database
    .prepare(`SELECT ${COLUMNS} FROM invites WHERE outcome IS NOT 'replaced' ORDER BY sent_at DESC`)
    .all();
  return rows.map((row) => inviteRowSchema.parse(row));
}

export function findSavedInvite(database: DatabaseSync, accountId: string): Invite | null {
  const saved = database
    .prepare(`SELECT ${COLUMNS} FROM invites WHERE ? IN (account_id, offered_to) ORDER BY expires_at DESC`)
    .all(accountId)
    .map((row) => inviteRowSchema.parse(row));
  return saved.find(({ state }) => state === "waiting") ?? saved[0] ?? null;
}

export function replaceUnusedInvite(database: DatabaseSync, email: string): boolean {
  const { changes } = database
    .prepare("UPDATE invites SET outcome = 'replaced' WHERE email = ? AND (outcome IS NULL OR outcome = 'cancelled')")
    .run(email);
  return changes > 0;
}

export function endInvite(database: DatabaseSync, id: string): void {
  database.prepare("UPDATE invites SET outcome = 'cancelled' WHERE id = ? AND outcome IS NULL").run(id);
}

export function addInvite(database: DatabaseSync, email: string, sentBy: string): Invite {
  const now = Date.now();
  const row = database
    .prepare(
      `INSERT INTO invites (id, email, sent_by, sent_at, expires_at) VALUES (?, ?, ?, ?, ?) RETURNING ${COLUMNS}`,
    )
    .get(randomUUID(), email, sentBy, now, now + INVITE_LASTS_MS);
  return inviteRowSchema.parse(row);
}

export function saveInvite(database: DatabaseSync, inviteId: string, { id: accountId, isNew }: Account): void {
  dropAccountMadeWith(database, inviteId, accountId);
  database
    .prepare(
      `UPDATE invites SET made_account = iif(account_id IS ?, made_account, ?), account_id = ?, offered_to = NULL
       WHERE id = ? AND outcome IS NULL`,
    )
    .run(accountId, Number(isNew), accountId, inviteId);
}

export function shareAccount(database: DatabaseSync, accountId: string, inviteId: string | null): void {
  database.prepare("UPDATE invites SET made_account = 0 WHERE account_id = ? AND id IS NOT ?").run(accountId, inviteId);
}

export function offerInvite(database: DatabaseSync, inviteId: string, accountId: string | null): void {
  database.prepare("UPDATE invites SET offered_to = ? WHERE id = ? AND outcome IS NULL").run(accountId, inviteId);
}

export function spendInvite(database: DatabaseSync, inviteId: string, accountId: string): boolean {
  dropAccountMadeWith(database, inviteId, accountId);
  const { changes } = database
    .prepare("UPDATE invites SET outcome = 'used', account_id = ? WHERE id = ? AND outcome IS NULL AND expires_at > ?")
    .run(accountId, inviteId, Date.now());
  return changes === 1;
}

function dropAccountMadeWith(database: DatabaseSync, inviteId: string, keptAccountId: string | null): void {
  database
    .prepare(
      `DELETE FROM users WHERE emailVerified = 0 AND id IS NOT ?
       AND id = (SELECT account_id FROM invites WHERE id = ? AND made_account = 1 AND outcome IS NULL)`,
    )
    .run(keptAccountId, inviteId);
}
