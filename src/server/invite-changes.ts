import { z } from "zod";

import { answerCancel, answerSendAgain, mayInvite } from "../lib/access-rules.ts";
import type { InviteRefusal } from "../lib/access-rules.ts";
import type { Invite, SentInviteReply } from "../lib/invites.ts";
import type { User } from "../lib/user.ts";
import { changeAsAdmin } from "./admin-change.ts";
import type { Admin, AdminChange } from "./admin-change.ts";
import { saveEntry } from "./audit-entries.ts";
import { transact } from "./current-database.ts";
import { emailInvite } from "./invite-email.ts";
import { inviteLink } from "./invite-link.ts";
import { addInvite, endInvite, findInvite, noteFailedEmail, replaceUnusedInvite } from "./invites.ts";
import { shareAccess } from "./locks.ts";
import { hasConfirmedAccount } from "./people.ts";
import { fail, readJson } from "./requests.ts";

type Refused = { refusal: string };
type InviteChange = AdminChange<Invite | Refused>;
type Applied = Awaited<ReturnType<InviteChange["apply"]>>;

const MAX_LENGTH = 100;
const wantedSchema = z.object({ id: z.uuid() });

const ENDINGS: Record<Exclude<InviteRefusal, "has-account">, string> = {
  expired: "That invite has already expired.",
  used: "That invite was already used.",
  replaced: "There's already a newer invite for that address.",
  cancelled: "That invite was already cancelled.",
};

export function inviteTo(email: string): InviteChange {
  return {
    isAllowed: ({ role }) => mayInvite(role),
    apply: async (admin) => ((await hasConfirmedAccount(email)) ? refuse("has-account", email) : sendNew(email, admin)),
  };
}

export function inviteAgain(id: string): InviteChange {
  return changeInvite(id, async (invite, admin) => {
    const answer = answerSendAgain(invite);
    return answer === "yes" ? sendNew(invite.email, admin) : refuse(answer, invite.email);
  });
}

export function cancelInvite(id: string): InviteChange {
  return changeInvite(id, async (invite) => {
    const answer = answerCancel(invite);
    if (answer !== "yes") {
      return refuse(answer, invite.email);
    }
    if (!(await endInvite(id))) {
      return refuse("used", invite.email);
    }
    return { result: invite, entry: { action: "cancelled-invite", about: invite.email, before: null, after: null } };
  });
}

export async function answerSent(sent: Invite, headers: Headers): Promise<Response> {
  const wasEmailed = await emailInvite(sent.email, await inviteLink(sent.id, headers));
  if (!wasEmailed) {
    await saveUnsent(sent);
  }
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

function changeInvite(id: string, change: (invite: Invite, admin: User) => Promise<Applied>): InviteChange {
  return {
    isAllowed: ({ role }) => mayInvite(role),
    apply: async (admin) => {
      const invite = await findInvite(id);
      return invite ? change(invite, admin) : { result: { refusal: "That invite doesn't exist." }, entry: null };
    },
  };
}

async function saveUnsent({ id, email, sentBy }: Invite): Promise<void> {
  await transact(async () => {
    await shareAccess();
    await noteFailedEmail(id);
    await saveEntry(sentBy, { action: "failed-to-email-invite", about: email, before: null, after: null });
  });
}

async function sendNew(email: string, admin: User): Promise<Applied> {
  const action = (await replaceUnusedInvite(email)) ? "sent-invite-again" : "sent-invite";
  const result = await addInvite(email, admin.email);
  return { result, entry: { action, about: email, before: null, after: null } };
}

function refuse(reason: InviteRefusal, email: string): Applied {
  const refusal = reason === "has-account" ? `${email} already has an account.` : ENDINGS[reason];
  return { result: { refusal }, entry: null };
}
