import { sql } from "kysely";
import { z } from "zod";

import { CHANGE, LOOK, nameOfApp } from "../../lib/connected-apps.ts";
import type { ConnectedApp } from "../../lib/connected-apps.ts";
import { currentDatabase, transact } from "../current-database.ts";
import { storedIdentifier } from "../stored-identifier.ts";

export type Connection = { id: string; userId: string; mayLook: boolean; mayChange: boolean };

const SESSION_PREFIX = "app:";
const TOKEN = /^[A-Za-z]{32}$/u;
const scopesSchema = z
  .string()
  .transform((saved): unknown => JSON.parse(saved))
  .pipe(z.array(z.string()));

export function sessionOf({ id }: Connection): string {
  return `${SESSION_PREFIX}${id}`;
}

export async function findConnection(token: string): Promise<Connection | null> {
  if (!TOKEN.test(token)) {
    return null;
  }
  const found = await currentDatabase()
    .selectFrom("oauth_access_tokens as token")
    .innerJoin("oauth_consents as consent", (join) =>
      join.onRef("consent.clientId", "=", "token.clientId").onRef("consent.userId", "=", "token.userId"),
    )
    .select(["consent.id", "consent.userId", "token.scopes as given", "consent.scopes as allowed"])
    .where("token.token", "=", await storedIdentifier(token))
    .where("token.expiresAt", ">", sql<Date>`clock_timestamp()`)
    .where("token.revoked", "is", null)
    .where("token.confirmation", "is", null)
    .whereRef("token.createdAt", ">=", "consent.createdAt")
    .executeTakeFirst();
  if (!found) {
    return null;
  }
  const allowed = new Set(scopesSchema.parse(found.allowed));
  const scopes = new Set(scopesSchema.parse(found.given).filter((scope) => allowed.has(scope)));
  const { id, userId } = found;
  const mayChange = scopes.has(CHANGE);
  return { id, userId, mayLook: mayChange || scopes.has(LOOK), mayChange };
}

export async function holdConnections(userId: string, sessionIds: string[]): Promise<string[]> {
  const ids = sessionIds.flatMap((id) => (id.startsWith(SESSION_PREFIX) ? id.slice(SESSION_PREFIX.length) : []));
  if (ids.length === 0) {
    return [];
  }
  const held = await currentDatabase()
    .selectFrom("oauth_consents")
    .select(["id", "scopes"])
    .where((eb) => eb("id", "=", eb.fn.any(eb.val(ids))))
    .where("userId", "=", userId)
    .orderBy("id")
    .forKeyShare()
    .execute();
  return held.flatMap(({ id, scopes }) =>
    scopesSchema.parse(scopes).includes(CHANGE) ? `${SESSION_PREFIX}${id}` : [],
  );
}

export async function listConnectedApps(userId: string): Promise<ConnectedApp[]> {
  const connected = await currentDatabase()
    .selectFrom("oauth_consents as consent")
    .innerJoin("oauth_clients as client", "client.clientId", "consent.clientId")
    .select(["consent.id", "client.name", "consent.scopes", "consent.createdAt"])
    .where("consent.userId", "=", userId)
    .orderBy("consent.createdAt", "desc")
    .orderBy("consent.id")
    .execute();
  return connected.map(({ id, name, scopes, createdAt }) => ({
    id,
    name: nameOfApp(name),
    mayChange: scopesSchema.parse(scopes).includes(CHANGE),
    connectedAt: createdAt.getTime(),
  }));
}

export async function disconnect(userId: string, id: string): Promise<boolean> {
  return transact(async () => {
    const gone = await currentDatabase()
      .deleteFrom("oauth_consents")
      .where("id", "=", id)
      .where("userId", "=", userId)
      .returning("clientId")
      .executeTakeFirst();
    if (!gone) {
      return false;
    }
    await deleteTokens([userId], gone.clientId);
    await currentDatabase()
      .updateTable("oauth_clients")
      .set({ updatedAt: new Date() })
      .where("clientId", "=", gone.clientId)
      .execute();
    return true;
  });
}

export async function endConnectionsOf(userIds: string[]): Promise<void> {
  await currentDatabase()
    .deleteFrom("oauth_consents")
    .where((eb) => eb("userId", "=", eb.fn.any(eb.val(userIds))))
    .execute();
  await deleteTokens(userIds, null);
}

async function deleteTokens(userIds: string[], clientId: string | null): Promise<void> {
  const isTheirs = sql<boolean>`"userId" = ANY(${userIds}) AND (${clientId}::text IS NULL OR "clientId" = ${clientId})`;
  await currentDatabase().deleteFrom("oauth_access_tokens").where(isTheirs).execute();
  await currentDatabase().deleteFrom("oauth_refresh_tokens").where(isTheirs).execute();
}
