import { closeDatabases, db } from "../server/db.ts";

type Version = 2 | 3 | 5;
type Row = Record<string, unknown>;

const WITHOUT_SETTINGS = "DROP TABLE settings; DROP TABLE audit_log; DROP TABLE invites;";
const WITHOUT_BLOCKS = "ALTER TABLE users DROP COLUMN is_blocked; ALTER TABLE users DROP COLUMN last_seen_at;";
const WITHOUT_ADMINS = "ALTER TABLE users DROP COLUMN is_admin; ALTER TABLE users DROP COLUMN is_exception;";
const WITHOUT_REVISIONS = "ALTER TABLE fables DROP COLUMN revision; ALTER TABLE fables DROP COLUMN last_save;";
const WITHOUT_HOUSES =
  "DROP TABLE fable_floor_pictures; ALTER TABLE fables DROP COLUMN house; ALTER TABLE fables DROP COLUMN arrangement;";

export async function goBackToVersion(version: Version): Promise<Row[]> {
  const database = await db();
  const undo = version === 5 ? WITHOUT_REVISIONS : `${WITHOUT_REVISIONS} ${WITHOUT_HOUSES}`;
  database.exec(`${WITHOUT_ADMINS} ${WITHOUT_BLOCKS} ${WITHOUT_SETTINGS} ${undo} PRAGMA user_version = ${version};`);
  const { fables } = await storedFables();
  await closeDatabases();
  return fables;
}

export async function storedFables(): Promise<{ fables: Row[]; floorPictures: Row[] }> {
  const database = await db();
  const hasFloorPictures = database.prepare("SELECT 1 FROM sqlite_schema WHERE name = 'fable_floor_pictures'").get();
  const rowsOf = (query: string): Row[] =>
    database
      .prepare(query)
      .all()
      .map((row) => ({ ...row }));
  return {
    fables: rowsOf("SELECT * FROM fables ORDER BY id"),
    floorPictures: hasFloorPictures ? rowsOf("SELECT * FROM fable_floor_pictures ORDER BY fable_id, floor") : [],
  };
}
