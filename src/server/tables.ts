import type { Generated, GeneratedAlways, JSONColumnType } from "kysely";

import type { inviteOutcomeSchema } from "../lib/access-rules.ts";
import type { Arrangement } from "../lib/arrangement.ts";
import type { FableSettings } from "../lib/fable.ts";
import type { RoofPlan } from "../lib/house/roof-plan.ts";
import type { SavedPlan } from "../lib/plan/saved-plan.ts";
import type { AppTables } from "./app-tables.ts";
import type { AssistantTables } from "./assistant-tables.ts";
import type { DesignTables } from "./design-tables.ts";
import type { ReadingTables } from "./reading-tables.ts";
import type { Use } from "./usage/use.ts";

type MigrationsTable = { version: number; name: string; applied_at: Generated<Date> };

type UsersTable = {
  id: string;
  name: string;
  email: string;
  emailVerified: boolean;
  image: string | null;
  createdAt: Generated<Date>;
  updatedAt: Generated<Date>;
  is_admin: Generated<boolean>;
  is_blocked: Generated<boolean>;
  is_exception: Generated<boolean>;
  is_left_out: Generated<boolean>;
  last_seen_at: Date | null;
  link_until: Date | null;
};

type SessionsTable = {
  id: string;
  expiresAt: Date;
  token: string;
  createdAt: Generated<Date>;
  updatedAt: Date;
  ipAddress: string | null;
  userAgent: string | null;
  userId: string;
};

type AccountsTable = {
  id: string;
  accountId: string;
  providerId: string;
  userId: string;
  accessToken: string | null;
  refreshToken: string | null;
  idToken: string | null;
  accessTokenExpiresAt: Date | null;
  refreshTokenExpiresAt: Date | null;
  scope: string | null;
  password: string | null;
  createdAt: Generated<Date>;
  updatedAt: Date;
};

type VerificationsTable = {
  id: string;
  identifier: string;
  value: string;
  expiresAt: Date;
  createdAt: Generated<Date>;
  updatedAt: Generated<Date>;
};

type RateLimitsTable = { id: string; key: string; count: number; lastRequest: number };

type PasswordTriesTable = { person: string; kind: "password" | "email"; count: number; since: Date };

type SettingsTable = { name: string; value: string };

type InvitesTable = {
  id: string;
  email: string;
  sent_by: string;
  sent_at: Date;
  expires_at: Date;
  outcome: (typeof inviteOutcomeSchema.options)[number] | null;
  account_id: string | null;
  made_account: Generated<boolean>;
  offered_to: string | null;
  email_failed: Generated<boolean>;
};

type AuditLogTable = {
  id: GeneratedAlways<number>;
  at: Date;
  admin: string;
  action: string;
  about: string | null;
  value_before: string | null;
  value_after: string | null;
  signed_out: number | null;
};

type UsageEventsTable = {
  id: GeneratedAlways<number>;
  at: Date;
  user_id: string | null;
  fable_id: string | null;
  name: Use["name"];
  details: JSONColumnType<object>;
};

type UsageDaysTable = { day: Date; name: Use["name"]; times: number; times_without_admins: number };

type FablesTable = {
  id: string;
  user_id: string;
  title: string;
  settings: JSONColumnType<FableSettings>;
  roof: JSONColumnType<RoofPlan | null, string | null, string | null>;
  revision: number;
  last_save: string;
  created_at: Date;
  updated_at: Date;
};

type FableFloorsTable = {
  fable_id: string;
  position: number;
  name: string | null;
  storey: number;
  plan: JSONColumnType<SavedPlan>;
  arrangement: JSONColumnType<Arrangement | null, string | null, string | null>;
  width: number;
  height: number;
  picture_id: string | null;
  built_in_picture: string | null;
  drawn_id: string | null;
};

export type PicturesTable = {
  id: string;
  user_id: string;
  kind: "upload" | "prepared";
  key: string;
  size: number;
  is_stored: Generated<boolean>;
  is_lost: Generated<boolean>;
  type: "image/png" | "image/jpeg" | null;
  width: number | null;
  height: number | null;
  thumbnail: Buffer | null;
  made_from: string | null;
  created_at: Generated<Date>;
  unused_since: Date | null;
};

type DeletedFilesTable = { key: string; deleted_at: Generated<Date> };

type CleaningTable = {
  is_only_row: Generated<boolean>;
  began_at: Date;
  claim: string | null;
  lease_until: Date | null;
};

type LastBackupTable = { is_only_row: Generated<boolean>; taken_at: Date };

type BackedUpPicturesView = { id: string; key: string; size: number };

type FeatureTables = AppTables & AssistantTables & DesignTables & ReadingTables;

export type Tables = FeatureTables & {
  schema_migrations: MigrationsTable;
  users: UsersTable;
  sessions: SessionsTable;
  accounts: AccountsTable;
  verifications: VerificationsTable;
  rate_limits: RateLimitsTable;
  password_tries: PasswordTriesTable;
  settings: SettingsTable;
  invites: InvitesTable;
  audit_log: AuditLogTable;
  usage_events: UsageEventsTable;
  usage_days: UsageDaysTable;
  fables: FablesTable;
  fable_floors: FableFloorsTable;
  pictures: PicturesTable;
  deleted_files: DeletedFilesTable;
  cleaning: CleaningTable;
  last_backup: LastBackupTable;
  backed_up_pictures: BackedUpPicturesView;
};
