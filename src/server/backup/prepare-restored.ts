import { sql } from "kysely";

import { currentDatabase, transact } from "../current-database.ts";
import { requireSetting } from "../env.ts";
import { hasMigrations, migrateDatabase } from "../migrate.ts";
import { endEverythingUnfinished } from "../readings/interrupted.ts";
import { printLog, recordEnded } from "../readings/task-log.ts";
import type { TaskLog } from "../readings/task-log.ts";
import { readStorageSettings } from "../storage-settings.ts";
import { FileStore } from "./file-store.ts";

type UsedPicture = { key: string; size: number; usedIn: string };

export async function prepareRestored(): Promise<UsedPicture[]> {
  if (!(await hasMigrations(currentDatabase()))) {
    throw new Error("The database is empty. Restore the dump into it first.");
  }
  await refuseInUse();
  await migrateDatabase(requireSetting("DATABASE_URL"));
  const log: TaskLog = [];
  await transact(async () => {
    await endEverythingUnfinished(log);
    await forgetWhatIsNotBackedUp();
  });
  printLog(log);
  recordEnded(log);
  const missing = await findMissing();
  await markLost(missing);
  return missing;
}

async function refuseInUse(): Promise<void> {
  const person = await currentDatabase().selectFrom("users").select("id").limit(1).executeTakeFirst();
  if (!person) {
    throw new Error("The database has no account, so no dump was restored into it. Nothing was changed.");
  }
  const session = await currentDatabase().selectFrom("sessions").select("id").limit(1).executeTakeFirst();
  if (session) {
    throw new Error("Somebody is signed in, so this database is in use and wasn't just restored. Nothing was changed.");
  }
}

async function forgetWhatIsNotBackedUp(): Promise<void> {
  const database = currentDatabase();
  await database.deleteFrom("task_pages").execute();
  await database.updateTable("reading_tasks").set({ upload_id: null }).where("upload_id", "is not", null).execute();
  await database.updateTable("pictures").set({ is_lost: false }).where("is_lost", "=", true).execute();
  await sql`
    DELETE FROM pictures WHERE NOT EXISTS (SELECT FROM backed_up_pictures AS kept WHERE kept.id = pictures.id)
  `.execute(database);
}

async function findMissing(): Promise<UsedPicture[]> {
  const store = new FileStore(readStorageSettings());
  try {
    const [there, used] = await Promise.all([store.list(), findUsed()]);
    return used.filter(({ key, size }) => there.get(key) !== size);
  } finally {
    store.close();
  }
}

async function markLost(missing: UsedPicture[]): Promise<void> {
  const keys = missing.map(({ key }) => key);
  if (keys.length > 0) {
    await currentDatabase().updateTable("pictures").set({ is_lost: true }).where("key", "in", keys).execute();
  }
}

async function findUsed(): Promise<UsedPicture[]> {
  const { rows } = await sql<UsedPicture>`
    SELECT key, size, concat_ws(', ',
      (SELECT string_agg(DISTINCT 'Fable ' || fable_id, ', ') FROM fable_floors WHERE picture_id = picture.id),
      (SELECT string_agg(DISTINCT 'reading ' || reading_id, ', ') FROM reading_tasks WHERE picture_id = picture.id)
    ) AS "usedIn"
    FROM backed_up_pictures AS picture ORDER BY key
  `.execute(currentDatabase());
  return rows;
}
