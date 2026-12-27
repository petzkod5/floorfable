import { sql } from "kysely";

import { currentDatabase, transact } from "../current-database.ts";
import { requireSetting } from "../env.ts";
import { hasMigrations, migrateDatabase } from "../migrate.ts";
import { endEverythingUnfinished } from "../readings/interrupted.ts";
import { printLog } from "../readings/task-log.ts";
import type { TaskLog } from "../readings/task-log.ts";
import { readStorageSettings } from "../storage-settings.ts";
import { FileStore } from "./file-store.ts";

type UsedPicture = { key: string; size: number; usedIn: string };

export async function prepareRestored(): Promise<UsedPicture[]> {
  if (!(await hasMigrations(currentDatabase()))) {
    throw new Error("The database is empty. Restore the dump into it first.");
  }
  await migrateDatabase(requireSetting("DATABASE_URL"));
  const log: TaskLog = [];
  await transact(async () => {
    await refuseInUse();
    await endEverythingUnfinished(log);
    await forgetWhatIsNotBackedUp();
  });
  printLog(log);
  return findMissing();
}

async function refuseInUse(): Promise<void> {
  const session = await currentDatabase().selectFrom("sessions").select("id").limit(1).executeTakeFirst();
  if (session) {
    throw new Error("Somebody is signed in, so this database is in use and wasn't just restored. Nothing was changed.");
  }
}

async function forgetWhatIsNotBackedUp(): Promise<void> {
  const database = currentDatabase();
  await database.deleteFrom("task_pages").execute();
  await database.updateTable("reading_tasks").set({ upload_id: null }).where("upload_id", "is not", null).execute();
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
