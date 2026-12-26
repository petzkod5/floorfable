import { generateId } from "better-auth";

import { answerJoin, doInvitesWork, isListed, STRANGER } from "../lib/access-rules.ts";
import type { Answer, JoinRefusal } from "../lib/access-rules.ts";
import { PASSWORD_NEEDED } from "../lib/auth-messages.ts";
import type { Invite } from "../lib/invites.ts";
import { currentDatabase, transact } from "./current-database.ts";
import { findOpenedInvite } from "./invite-link.ts";
import { findSavedInvite, offerInvite, saveInvite, shareAccount, spendInvite } from "./invites.ts";
import { holdJoining } from "./locks.ts";
import { findPerson, findUnconfirmedAccount } from "./people.ts";
import { readSettings } from "./settings.ts";
import { findSuperAdmins } from "./super-admins.ts";

type JoinAnswer = Answer<JoinRefusal>;
export type Confirmation = JoinAnswer | "INVALID_TOKEN" | typeof PASSWORD_NEEDED;
type Newcomer = { id: string; email: string; invite: Invite | null };
type KnowsPassword = () => Promise<boolean>;

export async function answerStranger(): Promise<JoinAnswer> {
  return answerJoin(await readSettings(), STRANGER);
}

export async function answerVisitor(headers: Headers): Promise<{ answer: JoinAnswer; isInvited: boolean }> {
  const invite = await findOpenedInvite(headers);
  const answer = answerJoin(await readSettings(), { ...STRANGER, invite: invite?.state ?? null });
  return { answer, isInvited: answer === "yes" && invite?.state === "waiting" };
}

export async function answerNewcomer({ email, invite }: Omit<Newcomer, "id">): Promise<JoinAnswer> {
  const isSuperAdmin = isListed(email, findSuperAdmins());
  return answerJoin(await readSettings(), { isSuperAdmin, invite: invite?.state ?? null });
}

export async function admit(newcomer: Newcomer): Promise<JoinAnswer> {
  const { id, invite } = newcomer;
  const answer = await answerNewcomer(newcomer);
  const isSpending = answer === "yes" && invite?.state === "waiting" && doInvitesWork(await readSettings());
  return isSpending && !(await spendInvite(invite.id, id)) ? "INVITE_USED" : answer;
}

export async function confirmAccount(userId: string, knowsPassword: KnowsPassword | null): Promise<Confirmation> {
  return transact(async () => {
    const newcomer = await holdNewcomer(userId, null);
    const answer = typeof newcomer === "string" ? newcomer : await answerNewcomer(newcomer);
    if (answer !== "yes") {
      return answer;
    }
    if (knowsPassword && !(await knowsPassword())) {
      return PASSWORD_NEEDED;
    }
    return typeof newcomer === "string" ? newcomer : confirm(newcomer, knowsPassword !== null);
  });
}

export async function openForSuperAdmin(email: string): Promise<void> {
  if (!isListed(email, findSuperAdmins())) {
    return;
  }
  await transact(async () => {
    await holdJoining({ email, inviteId: null });
    await currentDatabase()
      .insertInto("users")
      .values({ id: generateId(), name: email.replace(/@.*$/u, ""), email: email.toLowerCase(), emailVerified: false })
      .onConflict((conflict) => conflict.column("email").doNothing())
      .execute();
  });
}

export async function startAgain(userId: string, invite: Invite | null): Promise<boolean> {
  return transact(async () => {
    const newcomer = await holdNewcomer(userId, invite);
    const isUnconfirmed = typeof newcomer !== "string";
    if (isUnconfirmed) {
      await currentDatabase()
        .deleteFrom("accounts")
        .where("userId", "=", userId)
        .where("providerId", "=", "credential")
        .execute();
      await shareAccount(userId, invite?.id ?? null);
    }
    if (invite) {
      await saveInvite(invite.id, { id: isUnconfirmed ? userId : null, isNew: false });
    }
    return newcomer !== "yes";
  });
}

export async function offerToUnconfirmed(email: string, invite: Invite): Promise<void> {
  await transact(async () => {
    await holdJoining({ email, inviteId: invite.id });
    const userId = isListed(email, findSuperAdmins()) ? null : await findUnconfirmedAccount(email);
    await offerInvite(invite.id, userId);
    if (userId !== null) {
      await shareAccount(userId, invite.id);
    }
  });
}

async function holdNewcomer(id: string, invite: Invite | null): Promise<Newcomer | "yes" | "INVALID_TOKEN"> {
  const known = await findPerson(id);
  await holdJoining({ email: known?.email ?? "", inviteId: invite?.id ?? null });
  const person = await findPerson(id);
  if (!person || person.isConfirmed) {
    return person ? "yes" : "INVALID_TOKEN";
  }
  return { id, email: person.email, invite: await findSavedInvite(id) };
}

async function confirm(newcomer: Newcomer, keepsPassword: boolean): Promise<Confirmation> {
  const answer = await admit(newcomer);
  if (answer === "yes") {
    const database = currentDatabase();
    const { id } = newcomer;
    await removeStrangers(id, keepsPassword);
    await database
      .updateTable("users")
      .set({ emailVerified: true, createdAt: new Date() })
      .where("id", "=", id)
      .execute();
  }
  return answer;
}

async function removeStrangers(userId: string, keepsPassword: boolean): Promise<void> {
  const database = currentDatabase();
  await database
    .deleteFrom("accounts")
    .where("userId", "=", userId)
    .$if(keepsPassword, (accounts) => accounts.where("providerId", "<>", "credential"))
    .execute();
  await database.deleteFrom("sessions").where("userId", "=", userId).execute();
}
