import { sql } from "kysely";

import { ChangedMeanwhileError, currentDatabase } from "./current-database.ts";

type Joining = { email: string; inviteId: string | null };

const ACCESS_LOCK = 204_000_001;
const ADDRESS_LOCKS = 204;

export async function holdAccessAlone(): Promise<void> {
  await sql`SELECT pg_advisory_xact_lock(${ACCESS_LOCK})`.execute(currentDatabase());
}

export async function shareAccess(): Promise<void> {
  await sql`SELECT pg_advisory_xact_lock_shared(${ACCESS_LOCK})`.execute(currentDatabase());
}

export async function holdJoining(joining: Joining): Promise<void> {
  await shareAccess();
  const addresses = await findAddresses(joining);
  await holdAddresses(addresses);
  await holdInvites(addresses, joining.inviteId);
  const changed = await findAddresses(joining);
  if (changed.some((address) => !addresses.includes(address))) {
    throw new ChangedMeanwhileError("Someone else has just used the same invite.");
  }
}

async function findAddresses({ email, inviteId }: Joining): Promise<string[]> {
  const address = email.toLowerCase();
  const { rows } = await sql<{ email: string }>`
    SELECT made.email
    FROM invites
    JOIN users AS made ON made.id = invites.account_id AND NOT made."emailVerified"
    LEFT JOIN users AS newcomer ON newcomer.email = ${address} AND NOT newcomer."emailVerified"
    WHERE invites.outcome IS NULL AND invites.made_account
      AND (invites.id = ${inviteId} OR newcomer.id IN (invites.account_id, invites.offered_to))
  `.execute(currentDatabase());
  return [address, ...rows.map((made) => made.email)];
}

async function holdAddresses(addresses: string[]): Promise<void> {
  await sql`
    SELECT pg_advisory_xact_lock(${ADDRESS_LOCKS}, key)
    FROM (SELECT DISTINCT hashtext(address) AS key FROM unnest(${addresses}::text[]) AS address ORDER BY key) AS keys
  `.execute(currentDatabase());
}

async function holdInvites(addresses: string[], inviteId: string | null): Promise<void> {
  const database = currentDatabase();
  const accounts = database
    .selectFrom("users")
    .select("id")
    .where("email", "in", addresses)
    .where("emailVerified", "=", false);
  await database
    .selectFrom("invites")
    .select("id")
    .where((eb) => eb.or([eb("id", "=", inviteId), eb("account_id", "in", accounts), eb("offered_to", "in", accounts)]))
    .orderBy("id")
    .forUpdate()
    .execute();
}
