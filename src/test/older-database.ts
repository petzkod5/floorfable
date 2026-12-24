import { closeDatabases, db } from "../server/db.ts";

const UNDO_ARRANGEMENTS = "ALTER TABLE fables DROP COLUMN arrangement;";

export async function goBackToVersion(version: 2 | 3): Promise<void> {
  const database = await db();
  database.exec(`${UNDO_ARRANGEMENTS} PRAGMA user_version = ${version};`);
  await closeDatabases();
}
