import { assistantConversations } from "./assistant-conversations.ts";
import { backups } from "./backups.ts";
import { claudeCalls } from "./claude-calls.ts";
import { cleaning } from "./cleaning.ts";
import { connectedApps } from "./connected-apps.ts";
import { designs } from "./designs.ts";
import { drawnFloors } from "./drawn-floors.ts";
import { earlierReadings } from "./earlier-readings.ts";
import { FIRST_MIGRATIONS } from "./first-migrations.ts";
import { leftOutAccounts } from "./left-out-accounts.ts";
import type { Migration } from "./migration.ts";
import { usageDays, usageEvents } from "./usage-events.ts";

export const MIGRATIONS: readonly Migration[] = [
  ...FIRST_MIGRATIONS,
  cleaning,
  earlierReadings,
  backups,
  claudeCalls,
  usageEvents,
  leftOutAccounts,
  usageDays,
  designs,
  connectedApps,
  assistantConversations,
  drawnFloors,
];
