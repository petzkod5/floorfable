import { sql } from "kysely";

import { ChangedMeanwhileError, currentDatabase } from "./current-database.ts";

type Joining = { email: string; inviteId: string | null };

const ACCESS_LOCK = 204_000_001;
const ADDRESS_LOCKS = 204;
const TAKING_LOCKS = { tasks: 206_000_001, questions: 206_000_002 };

export async function holdAccessAlone(): Promise<void> {
  await sql`SELECT pg_advisory_xact_lock(${ACCESS_LOCK})`.execute(currentDatabase());
}

export async function shareAccess(): Promise<void> {
  await sql`SELECT pg_advisory_xact_lock_shared(${ACCESS_LOCK})`.execute(currentDatabase());
}

export async function holdTaking(what: keyof typeof TAKING_LOCKS): Promise<void> {
  await sql`SELECT pg_advisory_xact_lock(${TAKING_LOCKS[what]})`.execute(currentDatabase());
}

export async function holdJoining(joining: Joining): Promise<void> {
  await shareAccess();
  const addresses = await findAddresses(joining);
  await holdAddresses(addresses);
  await holdInvites(addresses, joining.inviteId);
  const now = await findAddresses(joining);
  const added = now.filter((address) => !addresses.includes(address));
  if (added.length > 0) {
    await holdAtOnce(added);
    await holdInvites(added, joining.inviteId);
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
    SELECT pg_advisory_xact_lock(key)
    FROM (SELECT DISTINCT hashtextextended(address, ${ADDRESS_LOCKS}) AS key FROM unnest(${addresses}::text[]) AS address ORDER BY key) AS keys
  `.execute(currentDatabase());
}

async function holdAtOnce(addresses: string[]): Promise<void> {
  const { rows } = await sql<{ areFree: boolean }>`
    SELECT bool_and(pg_try_advisory_xact_lock(hashtextextended(address, ${ADDRESS_LOCKS}))) AS "areFree"
    FROM unnest(${addresses}::text[]) AS address
  `.execute(currentDatabase());
  if (!rows.every(({ areFree }) => areFree)) {
    throw new ChangedMeanwhileError("Someone else is using the same invite.");
  }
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
