import { sql } from "kysely";

import { runInBackground } from "./background.ts";
import { currentDatabase } from "./current-database.ts";
import type { SignedInUser } from "./people.ts";
import { writeAndRecord } from "./usage/record-usage.ts";

const ONE_HOUR = 60 * 60_000;

export function noteSeen(user: SignedInUser): void {
  runInBackground(async () => saveSeen(user, Date.now()));
}

async function saveSeen(user: SignedInUser, now: number): Promise<void> {
  const justBeforeToday = new Date(now).setUTCHours(0, 0, 0, 0) - 1;
  const isDue = sql<boolean>`coalesce(last_seen_at, 'epoch') <= ${new Date(Math.max(now - ONE_HOUR, justBeforeToday))}`;
  const due = await currentDatabase()
    .selectFrom("users")
    .select("id")
    .where("id", "=", user.id)
    .where(isDue)
    .executeTakeFirst();
  if (due) {
    await writeAndRecord(user, async (events) => {
      const at = new Date(now);
      const { numUpdatedRows } = await currentDatabase()
        .updateTable("users")
        .set({ last_seen_at: at })
        .where("id", "=", user.id)
        .where(isDue)
        .executeTakeFirstOrThrow();
      if (numUpdatedRows === 1n) {
        events.push({ name: "visited", at, userId: user.id, fableId: null, details: {} });
      }
    });
  }
}
