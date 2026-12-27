import { backups } from "./backups.ts";
import { claudeCalls } from "./claude-calls.ts";
import { cleaning } from "./cleaning.ts";
import { earlierReadings } from "./earlier-readings.ts";
import { failedInviteEmails } from "./failed-invite-emails.ts";
import { initial } from "./initial.ts";
import { leftOutAccounts } from "./left-out-accounts.ts";
import type { Migration } from "./migration.ts";
import { noUsableSecrets } from "./no-usable-secrets.ts";
import { pictures } from "./pictures.ts";
import { readings } from "./readings.ts";
import { thumbnails } from "./thumbnails.ts";
import { usageDays, usageEvents } from "./usage-events.ts";

export const MIGRATIONS: readonly Migration[] = [
  initial,
  failedInviteEmails,
  noUsableSecrets,
  pictures,
  readings,
  thumbnails,
  cleaning,
  earlierReadings,
  backups,
  claudeCalls,
  usageEvents,
  leftOutAccounts,
  usageDays,
];
