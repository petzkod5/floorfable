import { generateId } from "better-auth";

import { answerJoin, doInvitesWork, isListed, STRANGER } from "../lib/access-rules.ts";
import type { Answer, JoinRefusal } from "../lib/access-rules.ts";
import { PASSWORD_NEEDED } from "../lib/auth-messages.ts";
import type { BUSY } from "../lib/auth-messages.ts";
import type { Invite } from "../lib/invites.ts";
import { saveEntry } from "./audit-entries.ts";
import { currentDatabase, transact, transactUnlessBusy } from "./current-database.ts";
import { findOpenedInvite } from "./invite-link.ts";
import { findSavedInvite, offerInvite, saveInvite, shareAccount, spendInvite } from "./invites.ts";
import { holdJoining } from "./locks.ts";
import { findPerson, findUnconfirmedAccount, keepForLink, noteSignUp } from "./people.ts";
import { readSettings } from "./settings.ts";
import { findSuperAdmins } from "./super-admins.ts";
import { takeTurn } from "./turns.ts";

type JoinAnswer = Answer<JoinRefusal>;
export type Confirmation = JoinAnswer | "INVALID_TOKEN" | typeof PASSWORD_NEEDED | typeof BUSY;
type Account = { id: string; email: string };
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
  const { id, email, invite } = newcomer;
  const answer = await answerNewcomer(newcomer);
  if (answer !== "yes") {
    return answer;
  }
  const spent = invite?.state === "waiting" && doInvitesWork(await readSettings()) ? invite : null;
  if (spent && !(await spendInvite(spent.id, id))) {
    return "INVITE_USED";
  }
  await noteJoining(email, spent);
  return answer;
}

async function noteJoining(email: string, invite: Invite | null): Promise<void> {
  const [before, after] = invite ? [invite.email, invite.sentBy] : [null, null];
  await saveEntry(email, { action: "joined", about: email, before, after });
}

export function lineForLinksOf(userId: string): string {
  return `links of ${userId}`;
}

export async function confirmAccount(
  { id, email }: Account,
  knowsPassword: KnowsPassword | null,
): Promise<Confirmation> {
  return takeTurn(lineForLinksOf(id), async () =>
    transact(async () => {
      await holdJoining({ email, inviteId: null });
      return confirmIfAdmitted(id, knowsPassword);
    }),
  );
}

export async function prepareForPassword(email: string, invite: Invite | null): Promise<void> {
  await transactUnlessBusy(async () => {
    await holdJoining({ email, inviteId: invite?.id ?? null });
    const isSuperAdmin = isListed(email, findSuperAdmins());
    if (isSuperAdmin) {
      await openAccount(email);
    }
    await keepForLink(email);
    if (invite) {
      await offerToUnconfirmed(isSuperAdmin ? null : await findUnconfirmedAccount(email), invite);
    }
  });
}

export async function startAgain({ id, email }: Account, invite: Invite | null): Promise<boolean> {
  return transact(async () => {
    await holdJoining({ email, inviteId: invite?.id ?? null });
    const newcomer = await findNewcomer(id);
    const isUnconfirmed = typeof newcomer !== "string";
    if (isUnconfirmed) {
      await noteSignUp(id);
      await currentDatabase()
        .deleteFrom("accounts")
        .where("userId", "=", id)
        .where("providerId", "=", "credential")
        .execute();
      await shareAccount(id, invite?.id ?? null);
    }
    if (invite) {
      await saveInvite(invite.id, { id: isUnconfirmed ? id : null, isNew: false });
    }
    return newcomer !== "yes";
  });
}

async function confirmIfAdmitted(id: string, knowsPassword: KnowsPassword | null): Promise<Confirmation> {
  const newcomer = await findNewcomer(id);
  const answer = typeof newcomer === "string" ? newcomer : await answerNewcomer(newcomer);
  if (answer !== "yes") {
    return answer;
  }
  if (knowsPassword && !(await knowsPassword())) {
    return PASSWORD_NEEDED;
  }
  return typeof newcomer === "string" ? newcomer : confirm(newcomer, knowsPassword !== null);
}

async function openAccount(email: string): Promise<void> {
  await currentDatabase()
    .insertInto("users")
    .values({ id: generateId(), name: email.replace(/@.*$/u, ""), email: email.toLowerCase(), emailVerified: false })
    .onConflict((conflict) => conflict.column("email").doNothing())
    .execute();
}

async function offerToUnconfirmed(userId: string | null, invite: Invite): Promise<void> {
  await offerInvite(invite.id, userId);
  if (userId !== null) {
    await shareAccount(userId, invite.id);
  }
}

async function findNewcomer(id: string): Promise<Newcomer | "yes" | "INVALID_TOKEN"> {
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
