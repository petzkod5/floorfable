import { failedInviteEmails } from "./failed-invite-emails.ts";
import { initial } from "./initial.ts";
import type { Migration } from "./migration.ts";
import { noUsableSecrets } from "./no-usable-secrets.ts";

export const MIGRATIONS: readonly Migration[] = [initial, failedInviteEmails, noUsableSecrets];
