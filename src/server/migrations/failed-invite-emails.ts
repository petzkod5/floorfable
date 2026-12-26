import type { Migration } from "./migration.ts";

export const failedInviteEmails: Migration = {
  name: "failed-invite-emails",
  sql: "ALTER TABLE invites ADD COLUMN email_failed boolean NOT NULL DEFAULT false;",
};
