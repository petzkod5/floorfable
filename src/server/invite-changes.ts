import type { DatabaseSync } from "node:sqlite";

import { z } from "zod";

import { answerCancel, answerSendAgain, mayInvite } from "../lib/access-rules.ts";
import type { InviteRefusal } from "../lib/access-rules.ts";
import type { Invite, SentInviteReply } from "../lib/invites.ts";
import type { User } from "../lib/user.ts";
import { changeAsAdmin } from "./admin-change.ts";
import type { Admin, AdminChange } from "./admin-change.ts";
import { emailInvite } from "./invite-email.ts";
import { inviteLink } from "./invite-link.ts";
import { addInvite, endInvite, findInvite, replaceUnusedInvite } from "./invites.ts";
import { hasConfirmedAccount } from "./people.ts";
import { fail, readJson } from "./requests.ts";

type Refused = { refusal: string };
type InviteChange = AdminChange<Invite | Refused>;
type Applied = ReturnType<InviteChange["apply"]>;

const MAX_LENGTH = 100;
const wantedSchema = z.object({ id: z.string() });

const ENDINGS: Record<Exclude<InviteRefusal, "has-account">, string> = {
  expired: "That invite has already expired.",
  used: "That invite was already used.",
  replaced: "There's already a newer invite for that address.",
  cancelled: "That invite was already cancelled.",
};

export function inviteTo(email: string): InviteChange {
  return {
    isAllowed: ({ role }) => mayInvite(role),
    apply: (database, admin) =>
      hasConfirmedAccount(database, email) ? refuse("has-account", email) : sendNew(database, email, admin),
  };
}

export function inviteAgain(id: string): InviteChange {
  return changeInvite(id, (database, invite, admin) => {
    const answer = answerSendAgain(invite);
    return answer === "yes" ? sendNew(database, invite.email, admin) : refuse(answer, invite.email);
  });
}

export function cancelInvite(id: string): InviteChange {
  return changeInvite(id, (database, invite) => {
    const answer = answerCancel(invite);
    if (answer !== "yes") {
      return refuse(answer, invite.email);
    }
    endInvite(database, id);
    return { result: invite, entry: { action: "cancelled-invite", about: invite.email, before: null, after: null } };
  });
}

export async function answerSent(sent: Invite, headers: Headers): Promise<Response> {
  const wasEmailed = await emailInvite(sent.email, await inviteLink(sent.id, headers));
  return Response.json({ invite: sent, wasEmailed } satisfies SentInviteReply, { status: 201 });
}

export async function changeInviteAsAdmin(admin: Admin, change: InviteChange): Promise<Invite | Response> {
  const changed = await changeAsAdmin(admin, change);
  if (changed === "not-allowed") {
    return fail(403, "Only an admin can send and cancel invites.");
  }
  return "refusal" in changed ? fail(409, changed.refusal) : changed;
}

export async function changeAskedInvite(
  request: Request,
  admin: Admin,
  changeOf: (id: string) => InviteChange,
): Promise<Invite | Response> {
  const wanted = await readJson(request, wantedSchema, MAX_LENGTH);
  return wanted instanceof Response ? wanted : changeInviteAsAdmin(admin, changeOf(wanted.id));
}

function changeInvite(
  id: string,
  change: (database: DatabaseSync, invite: Invite, admin: User) => Applied,
): InviteChange {
  return {
    isAllowed: ({ role }) => mayInvite(role),
    apply: (database, admin) => {
      const invite = findInvite(database, id);
      return invite
        ? change(database, invite, admin)
        : { result: { refusal: "That invite doesn't exist." }, entry: null };
    },
  };
}

function sendNew(database: DatabaseSync, email: string, admin: User): Applied {
  const action = replaceUnusedInvite(database, email) ? "sent-invite-again" : "sent-invite";
  const result = addInvite(database, email, admin.email);
  return { result, entry: { action, about: email, before: null, after: null } };
}

function refuse(reason: InviteRefusal, email: string): Applied {
  const refusal = reason === "has-account" ? `${email} already has an account.` : ENDINGS[reason];
  return { result: { refusal }, entry: null };
}
