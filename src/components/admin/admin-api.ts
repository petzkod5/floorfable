import { accessSettingsSchema } from "../../lib/access-rules.ts";
import type { AccessSettings, NewAccounts } from "../../lib/access-rules.ts";
import { auditPartSchema } from "../../lib/audit.ts";
import type { AuditEntry, AuditGroup, AuditPart } from "../../lib/audit.ts";
import { emergencyReplySchema } from "../../lib/emergency.ts";
import type { EmergencyReply } from "../../lib/emergency.ts";
import { inviteLinkReplySchema, invitesReplySchema, sentInviteReplySchema } from "../../lib/invites.ts";
import type { Invite, SentInviteReply } from "../../lib/invites.ts";
import { historyReplySchema, peopleReplySchema } from "../../lib/people.ts";
import type { ListedPerson } from "../../lib/people.ts";
import { RefusedError } from "../refused-error.ts";
import { request } from "../request.ts";
import { SignedOutError } from "../signed-out-error.ts";

export type AuditQuestion = { group: AuditGroup | null; before: string | null };

const NOT_FOUND = 404;

export async function loadSettings(): Promise<AccessSettings> {
  return accessSettingsSchema.parse(await ask("/api/admin/settings", {}));
}

export async function foreseeEmergency(): Promise<EmergencyReply> {
  return emergencyReplySchema.parse(await ask("/api/admin/sign-in", {}));
}

export async function saveSignIn(isSignInOn: boolean): Promise<void> {
  await ask("/api/admin/sign-in", change("PUT", { isSignInOn }));
}

export async function saveNewAccounts(newAccounts: NewAccounts): Promise<void> {
  await ask("/api/admin/new-accounts", change("PUT", { newAccounts }));
}

export async function requestAuditPart({ group, before }: AuditQuestion, signal: AbortSignal): Promise<AuditPart> {
  const question = new URLSearchParams({ ...(group && { group }), ...(before !== null && { before }) });
  return auditPartSchema.parse(await ask(`/api/admin/audit-log?${question.toString()}`, { signal }));
}

export async function loadInvites(): Promise<Invite[]> {
  const { invites } = invitesReplySchema.parse(await ask("/api/admin/invites", {}));
  return invites;
}

export async function sendInvite(email: string): Promise<SentInviteReply> {
  return sentInviteReplySchema.parse(await ask("/api/admin/invites", change("POST", { email })));
}

export async function sendInviteAgain(id: string): Promise<SentInviteReply> {
  return sentInviteReplySchema.parse(await ask("/api/admin/invites/again", change("POST", { id })));
}

export async function cancelInvite(id: string): Promise<void> {
  await ask("/api/admin/invites/cancel", change("POST", { id }));
}

export async function loadInviteLink(id: string): Promise<string> {
  const { link } = inviteLinkReplySchema.parse(await ask("/api/admin/invites/link", change("POST", { id })));
  return link;
}

export async function loadPeople(): Promise<ListedPerson[]> {
  const { people } = peopleReplySchema.parse(await ask("/api/admin/people", {}));
  return people;
}

export async function loadHistory(id: string): Promise<AuditEntry[]> {
  const question = new URLSearchParams({ id });
  const { entries } = historyReplySchema.parse(await ask(`/api/admin/people/history?${question.toString()}`, {}));
  return entries;
}

export async function setAdmin(id: string, isAdmin: boolean): Promise<void> {
  await ask("/api/admin/people/admin", change("PUT", { id, isAdmin }));
}

export async function setException(id: string, isException: boolean): Promise<void> {
  await ask("/api/admin/people/exception", change("PUT", { id, isException }));
}

export async function setBlocked(id: string, isBlocked: boolean): Promise<void> {
  await ask("/api/admin/people/blocked", change("PUT", { id, isBlocked }));
}

export async function deleteAccount(id: string, typedEmail: string): Promise<void> {
  await ask("/api/admin/people/delete", change("POST", { id, typedEmail }));
}

function change(method: "POST" | "PUT", wanted: object): RequestInit {
  return { method, headers: { "content-type": "application/json" }, body: JSON.stringify(wanted) };
}

async function ask(url: string, init: RequestInit): Promise<unknown> {
  try {
    return await request(url, init);
  } catch (error) {
    if (error instanceof RefusedError && error.status === NOT_FOUND) {
      throw new SignedOutError("You can't use Admin any more. You're signed out or no longer an admin.", {
        cause: error,
      });
    }
    throw error;
  }
}
