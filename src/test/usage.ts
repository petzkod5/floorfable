import { finishBackground } from "../server/background.ts";
import { currentDatabase } from "../server/current-database.ts";
import { usageSchema } from "../server/usage/use.ts";
import type { Use } from "../server/usage/use.ts";

type SavedUse = { ids: (string | null)[]; what: Use };

export async function savedUses(): Promise<SavedUse[]> {
  await finishBackground();
  const events = await currentDatabase().selectFrom("usage_events").selectAll().orderBy("at").orderBy("id").execute();
  return events.map(({ user_id: userId, fable_id: fableId, name, details }) => ({
    ids: [userId, fableId],
    what: usageSchema.parse({ name, ...details }),
  }));
}

export async function forgetUses(): Promise<void> {
  await finishBackground();
  await currentDatabase().deleteFrom("usage_events").execute();
}
