import { sql } from "kysely";

import { currentDatabase } from "../current-database.ts";
import { holdJoining } from "../locks.ts";

type NeverConfirmed = { id: string; email: string };

const IS_OVER = sql<boolean>`
  NOT "emailVerified" AND "createdAt" <= clock_timestamp() - interval '30 days'
  AND (link_until IS NULL OR link_until <= clock_timestamp())
  AND NOT EXISTS (
    SELECT FROM verifications AS link WHERE link.value = users.id AND link."expiresAt" > clock_timestamp()
  )
  AND NOT EXISTS (
    SELECT FROM invites AS invite
    WHERE users.id IN (invite.account_id, invite.offered_to)
      AND invite.outcome IS NULL AND invite.expires_at > clock_timestamp()
  )
`;

export async function findNeverConfirmed(): Promise<NeverConfirmed[]> {
  return currentDatabase().selectFrom("users").select(["id", "email"]).where(IS_OVER).execute();
}

export async function deleteIfNeverConfirmed({ id, email }: NeverConfirmed): Promise<void> {
  await holdJoining({ email, inviteId: null });
  await currentDatabase().deleteFrom("users").where("id", "=", id).where(IS_OVER).execute();
}
