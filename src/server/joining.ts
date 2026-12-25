import type { DatabaseSync } from "node:sqlite";

import { generateId } from "better-auth";

import { answerJoin, doInvitesWork, isListed, STRANGER } from "../lib/access-rules.ts";
import type { Answer, JoinRefusal } from "../lib/access-rules.ts";
import type { Invite } from "../lib/invites.ts";
import { db, transactAlone, writeAlone } from "./db.ts";
import { findOpenedInvite } from "./invite-link.ts";
import { findSavedInvite, offerInvite, saveInvite, shareAccount, spendInvite } from "./invites.ts";
import { findPerson, findUnconfirmedAccount } from "./people.ts";
import { readSettings } from "./settings.ts";
import { findSuperAdmins } from "./super-admins.ts";

type JoinAnswer = Answer<JoinRefusal>;
export type Confirmation = JoinAnswer | "INVALID_TOKEN";
type Newcomer = { id: string; email: string; invite: Invite | null };
type Kept = "password" | "nothing";

export async function answerStranger(): Promise<JoinAnswer> {
  return answerJoin(readSettings(await db()), STRANGER);
}

export async function answerVisitor(headers: Headers): Promise<{ answer: JoinAnswer; isInvited: boolean }> {
  const invite = await findOpenedInvite(headers);
  const answer = answerJoin(readSettings(await db()), { ...STRANGER, invite: invite?.state ?? null });
  return { answer, isInvited: answer === "yes" && invite?.state === "waiting" };
}

export function answerNewcomer(database: DatabaseSync, { email, invite }: Omit<Newcomer, "id">): JoinAnswer {
  const isSuperAdmin = isListed(email, findSuperAdmins());
  return answerJoin(readSettings(database), { isSuperAdmin, invite: invite?.state ?? null });
}

export function admit(database: DatabaseSync, newcomer: Newcomer): JoinAnswer {
  const { id, invite } = newcomer;
  const answer = answerNewcomer(database, newcomer);
  const isSpending = answer === "yes" && invite?.state === "waiting" && doInvitesWork(readSettings(database));
  return isSpending && !spendInvite(database, invite.id, id) ? "INVITE_USED" : answer;
}

export async function answerUnconfirmed(userId: string): Promise<Confirmation> {
  const database = await db();
  const newcomer = findNewcomer(database, userId);
  return typeof newcomer === "string" ? newcomer : answerNewcomer(database, newcomer);
}

export async function confirmAccount(userId: string, kept: Kept): Promise<Confirmation> {
  return transactAlone((database) => {
    const newcomer = findNewcomer(database, userId);
    if (typeof newcomer === "string") {
      return newcomer;
    }
    const answer = admit(database, newcomer);
    if (answer === "yes") {
      removeStrangers(database, userId, kept);
      const now = new Date().toISOString();
      database.prepare("UPDATE users SET emailVerified = 1, createdAt = ? WHERE id = ?").run(now, userId);
    }
    return answer;
  });
}

export async function openForSuperAdmin(email: string): Promise<void> {
  if (!isListed(email, findSuperAdmins())) {
    return;
  }
  const now = new Date().toISOString();
  await writeAlone((database) =>
    database
      .prepare(
        `INSERT INTO users (id, name, email, emailVerified, createdAt, updatedAt) VALUES (?, ?, ?, 0, ?, ?)
         ON CONFLICT (email) DO NOTHING`,
      )
      .run(generateId(), email.replace(/@.*$/u, ""), email.toLowerCase(), now, now),
  );
}

export async function startAgain(userId: string, invite: Invite | null): Promise<boolean> {
  return transactAlone((database) => {
    const newcomer = findNewcomer(database, userId);
    const isUnconfirmed = typeof newcomer !== "string";
    if (isUnconfirmed) {
      database.prepare("DELETE FROM accounts WHERE userId = ? AND providerId = 'credential'").run(userId);
      shareAccount(database, userId, invite?.id ?? null);
    }
    if (invite) {
      saveInvite(database, invite.id, { id: isUnconfirmed ? userId : null, isNew: false });
    }
    return newcomer !== "yes";
  });
}

export async function offerToUnconfirmed(email: string, invite: Invite): Promise<void> {
  await transactAlone((database) => {
    const userId = isListed(email, findSuperAdmins()) ? null : findUnconfirmedAccount(database, email);
    offerInvite(database, invite.id, userId);
    if (userId !== null) {
      shareAccount(database, userId, invite.id);
    }
  });
}

function findNewcomer(database: DatabaseSync, id: string): Newcomer | "yes" | "INVALID_TOKEN" {
  const person = findPerson(database, id);
  if (!person || person.isConfirmed) {
    return person ? "yes" : "INVALID_TOKEN";
  }
  return { id, email: person.email, invite: findSavedInvite(database, id) };
}

function removeStrangers(database: DatabaseSync, userId: string, kept: Kept): void {
  database
    .prepare("DELETE FROM accounts WHERE userId = ? AND (providerId <> 'credential' OR ? = 'nothing')")
    .run(userId, kept);
  database.prepare("DELETE FROM sessions WHERE userId = ?").run(userId);
}
