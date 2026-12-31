import { sql } from "kysely";

import { runInBackground } from "./background.ts";
import { currentDatabase } from "./current-database.ts";
import { writeWhileSignedIn } from "./people.ts";
import type { SignedInUser } from "./people.ts";
import { recordUse } from "./usage/record-use.ts";

const ONE_HOUR = 60 * 60_000;

export function noteSeen(user: SignedInUser): void {
  runInBackground(async () => saveSeen(user, Date.now()));
}

async function saveSeen(user: SignedInUser, now: number): Promise<void> {
  const endOfYesterday = new Date(now).setUTCHours(0, 0, 0, 0) - 1;
  const isDue = sql<boolean>`coalesce(last_seen_at, 'epoch') <= ${new Date(Math.max(now - ONE_HOUR, endOfYesterday))}`;
  const due = await currentDatabase()
    .selectFrom("users")
    .select("id")
    .where("id", "=", user.id)
    .where(isDue)
    .executeTakeFirst();
  if (due) {
    const seen = await writeWhileSignedIn(user, async () =>
      currentDatabase()
        .updateTable("users")
        .set({ last_seen_at: new Date(now) })
        .where("id", "=", user.id)
        .where(isDue)
        .returning("id")
        .executeTakeFirst(),
    );
    if (typeof seen === "object") {
      recordUse({ userId: user.id, what: { name: "visited" } });
    }
  }
}
