import { closeDatabases, db } from "../server/db.ts";

const UNDO_LATER_CHANGES = "ALTER TABLE fables DROP COLUMN arrangement; DROP TABLE paid_work;";

export async function goBackToVersion(version: 2 | 3): Promise<void> {
  const database = await db();
  database.exec(`${UNDO_LATER_CHANGES} PRAGMA user_version = ${version};`);
  await closeDatabases();
}
