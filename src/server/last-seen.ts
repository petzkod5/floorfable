import { runInBackground } from "./background.ts";
import { db } from "./db.ts";
import { writeWhileSignedIn } from "./people.ts";
import type { SignedInUser } from "./people.ts";

const ONE_HOUR = 60 * 60_000;

export function noteSeen(user: SignedInUser): void {
  runInBackground(saveSeen(user, Date.now()));
}

async function saveSeen(user: SignedInUser, now: number): Promise<void> {
  const database = await db();
  const isDue = database.prepare("SELECT 1 FROM users WHERE id = ? AND ifnull(last_seen_at, 0) <= ?");
  if (!isDue.get(user.id, now - ONE_HOUR)) {
    return;
  }
  await writeWhileSignedIn(user, (writable) =>
    writable
      .prepare("UPDATE users SET last_seen_at = ? WHERE id = ? AND ifnull(last_seen_at, 0) <= ?")
      .run(now, user.id, now - ONE_HOUR),
  );
}
