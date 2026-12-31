import { accessSettingsSchema } from "../../lib/access-rules.ts";
import type { AccessSettings } from "../../lib/access-rules.ts";
import { auditPartSchema } from "../../lib/audit.ts";
import type { AuditGroup, AuditPart } from "../../lib/audit.ts";
import { emergencyReplySchema } from "../../lib/emergency.ts";
import type { EmergencyReply } from "../../lib/emergency.ts";
import { inviteLinkReplySchema, invitesReplySchema, sentInviteReplySchema } from "../../lib/invites.ts";
import type { Invite, SentInviteReply } from "../../lib/invites.ts";
import { lastBackupReplySchema } from "../../lib/last-backup.ts";
import type { LastBackupReply } from "../../lib/last-backup.ts";
import { modelReviewsReplySchema } from "../../lib/model-reviews.ts";
import type { DraftFile, ModelChoice, ModelReviewsReply } from "../../lib/model-reviews.ts";
import { historyReplySchema, peopleReplySchema } from "../../lib/people.ts";
import type { HistoryReply, PeopleReply } from "../../lib/people.ts";
import { usageReplySchema } from "../../lib/usage.ts";
import type { UsageQuestion, UsageReply } from "../../lib/usage.ts";
import { RefusedError } from "../refused-error.ts";
import { request, requestFile } from "../request.ts";
import { SignedOutError } from "../signed-out-error.ts";
import { noteAccessLost } from "./access-lost.ts";
import type { SettingChange } from "./saved-settings.ts";

export type AuditQuestion = { group: AuditGroup | null; before: string | null };

const NOT_FOUND = 404;
const PATIENCE_MS = 30_000;

export async function loadSettings(): Promise<AccessSettings> {
  return accessSettingsSchema.parse(await ask("/api/admin/settings", {}));
}

export async function loadLastBackup(): Promise<LastBackupReply> {
  return lastBackupReplySchema.parse(await ask("/api/admin/backup", {}));
}

export async function foreseeEmergency(): Promise<EmergencyReply> {
  return emergencyReplySchema.parse(await ask("/api/admin/sign-in", {}));
}

export async function saveSetting(wanted: SettingChange): Promise<void> {
  await ask(`/api/admin/${"newAccounts" in wanted ? "new-accounts" : "sign-in"}`, change("PUT", wanted));
}

export async function requestAuditPart({ group, before }: AuditQuestion, signal: AbortSignal): Promise<AuditPart> {
  const question = new URLSearchParams({ ...(group && { group }), ...(before !== null && { before }) });
  return auditPartSchema.parse(await ask(`/api/admin/audit-log?${question.toString()}`, { signal }));
}

export async function loadInvites(): Promise<Invite[]> {
  const { invites, now } = invitesReplySchema.parse(await ask("/api/admin/invites", {}));
  const clocksDiffer = Date.now() - now;
  return invites.map((invite) => ({
    ...invite,
    sentAt: invite.sentAt + clocksDiffer,
    expiresAt: invite.expiresAt + clocksDiffer,
  }));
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

export async function loadPeople(): Promise<PeopleReply> {
  return peopleReplySchema.parse(await ask("/api/admin/people", {}));
}

export async function loadHistory(id: string): Promise<HistoryReply> {
  const question = new URLSearchParams({ id });
  return historyReplySchema.parse(await ask(`/api/admin/people/history?${question.toString()}`, {}));
}

export async function setAdmin(id: string, isAdmin: boolean): Promise<void> {
  await ask("/api/admin/people/admin", change("PUT", { id, isAdmin }));
}

export async function setException(id: string, isException: boolean): Promise<void> {
  await ask("/api/admin/people/exception", change("PUT", { id, isException }));
}

export async function setLeftOut(id: string, isLeftOut: boolean): Promise<void> {
  await ask("/api/admin/people/left-out", change("PUT", { id, isLeftOut }));
}

export async function setBlocked(id: string, isBlocked: boolean): Promise<void> {
  await ask("/api/admin/people/blocked", change("PUT", { id, isBlocked }));
}

export async function deleteAccount(id: string, typedEmail: string): Promise<void> {
  await ask("/api/admin/people/delete", change("POST", { id, typedEmail }));
}

export async function loadUsage({ period, leavesOutAdmins }: UsageQuestion): Promise<UsageReply> {
  const question = new URLSearchParams({ period, leavesOutAdmins: String(leavesOutAdmins) });
  return usageReplySchema.parse(await ask(`/api/admin/usage?${question.toString()}`, {}));
}

export async function loadModelReviews(): Promise<ModelReviewsReply> {
  return modelReviewsReplySchema.parse(await ask("/api/admin/models", {}));
}

export async function saveModelChoice(choice: ModelChoice): Promise<void> {
  await ask("/api/admin/models/choice", change("POST", choice));
}

export async function loadDraftFile(wanted: DraftFile, signal: AbortSignal): Promise<Blob> {
  const question = new URLSearchParams(wanted);
  return whileAdmin(async () => requestFile(`/api/admin/models/file?${question.toString()}`, { signal }));
}

function change(method: "POST" | "PUT", wanted: object): RequestInit {
  return { method, headers: { "content-type": "application/json" }, body: JSON.stringify(wanted) };
}

async function ask(url: string, { signal, ...init }: RequestInit): Promise<unknown> {
  const patience = AbortSignal.timeout(PATIENCE_MS);
  return whileAdmin(async () =>
    request(url, { ...init, signal: signal ? AbortSignal.any([signal, patience]) : patience }),
  );
}

async function whileAdmin<Answer>(work: () => Promise<Answer>): Promise<Answer> {
  try {
    return await work();
  } catch (error) {
    if (error instanceof RefusedError && error.status === NOT_FOUND) {
      noteAccessLost();
      throw new SignedOutError("You can't use Admin any more. You're signed out or no longer an admin.", {
        cause: error,
      });
    }
    throw error;
  }
}
