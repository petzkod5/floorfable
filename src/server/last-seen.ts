import { runInBackground } from "./background.ts";
import { db } from "./db.ts";
import { writeWhileLetIn } from "./people.ts";

const ONE_HOUR = 60 * 60_000;

export function noteSeen(userId: string): void {
  runInBackground(saveSeen(userId, Date.now()));
}

async function saveSeen(userId: string, now: number): Promise<void> {
  const database = await db();
  const isDue = database.prepare("SELECT 1 FROM users WHERE id = ? AND ifnull(last_seen_at, 0) <= ?");
  if (!isDue.get(userId, now - ONE_HOUR)) {
    return;
  }
  await writeWhileLetIn(userId, (writable) =>
    writable
      .prepare("UPDATE users SET last_seen_at = ? WHERE id = ? AND ifnull(last_seen_at, 0) <= ?")
      .run(now, userId, now - ONE_HOUR),
  );
}
