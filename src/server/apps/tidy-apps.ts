import { currentDatabase } from "../current-database.ts";

const UNUSED_CLIENTS_LAST_MS = 30 * 24 * 60 * 60_000;

export async function tidyApps(now = Date.now()): Promise<void> {
  const database = currentDatabase();
  await database.deleteFrom("oauth_access_tokens").where("expiresAt", "<", new Date(now)).execute();
  await database.deleteFrom("oauth_refresh_tokens").where("expiresAt", "<", new Date(now)).execute();
  await database
    .deleteFrom("oauth_clients")
    .where("updatedAt", "<", new Date(now - UNUSED_CLIENTS_LAST_MS))
    .where((eb) => eb("clientId", "not in", eb.selectFrom("oauth_consents").select("clientId")))
    .execute();
}
