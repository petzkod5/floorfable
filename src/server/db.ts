import { mkdir } from "node:fs/promises";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import { setTimeout as pause } from "node:timers/promises";

import { z } from "zod";

import { dataFolder } from "./env.ts";

const MIGRATIONS = [
  `
  CREATE TABLE users (
    id TEXT PRIMARY KEY NOT NULL,
    name TEXT NOT NULL,
    email TEXT NOT NULL UNIQUE,
    emailVerified INTEGER NOT NULL,
    image TEXT,
    createdAt DATE NOT NULL,
    updatedAt DATE NOT NULL
  );
  CREATE TABLE sessions (
    id TEXT PRIMARY KEY NOT NULL,
    expiresAt DATE NOT NULL,
    token TEXT NOT NULL UNIQUE,
    createdAt DATE NOT NULL,
    updatedAt DATE NOT NULL,
    ipAddress TEXT,
    userAgent TEXT,
    userId TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE
  );
  CREATE INDEX sessions_by_user ON sessions(userId);
  CREATE TABLE accounts (
    id TEXT PRIMARY KEY NOT NULL,
    accountId TEXT NOT NULL,
    providerId TEXT NOT NULL,
    userId TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    accessToken TEXT,
    refreshToken TEXT,
    idToken TEXT,
    accessTokenExpiresAt DATE,
    refreshTokenExpiresAt DATE,
    scope TEXT,
    password TEXT,
    createdAt DATE NOT NULL,
    updatedAt DATE NOT NULL
  );
  CREATE INDEX accounts_by_user ON accounts(userId);
  CREATE TABLE verifications (
    id TEXT PRIMARY KEY NOT NULL,
    identifier TEXT NOT NULL,
    value TEXT NOT NULL,
    expiresAt DATE NOT NULL,
    createdAt DATE NOT NULL,
    updatedAt DATE NOT NULL
  );
  CREATE INDEX verifications_by_identifier ON verifications(identifier);
  CREATE TABLE rate_limits (
    id TEXT PRIMARY KEY NOT NULL,
    key TEXT NOT NULL UNIQUE,
    count INTEGER NOT NULL,
    lastRequest BIGINT NOT NULL
  );
  CREATE TABLE fables (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    plan TEXT NOT NULL,
    settings TEXT NOT NULL,
    picture BLOB NOT NULL,
    picture_type TEXT NOT NULL,
    width INTEGER NOT NULL,
    height INTEGER NOT NULL,
    created_at INTEGER NOT NULL,
    updated_at INTEGER NOT NULL
  );
  CREATE INDEX fables_by_user ON fables(user_id, updated_at DESC);
  `,
  `
  CREATE TABLE password_tries (
    person TEXT PRIMARY KEY NOT NULL,
    count INTEGER NOT NULL,
    since INTEGER NOT NULL
  );
  CREATE INDEX password_tries_by_age ON password_tries(since);
  `,
  `
  DELETE FROM sessions WHERE userId IN (SELECT id FROM users WHERE emailVerified = 0);
  `,
  `
  ALTER TABLE fables ADD COLUMN arrangement TEXT;
  `,
  `
  ALTER TABLE fables ADD COLUMN house TEXT;
  CREATE TABLE fable_floor_pictures (
    fable_id TEXT NOT NULL REFERENCES fables(id) ON DELETE CASCADE,
    floor INTEGER NOT NULL,
    picture BLOB NOT NULL,
    picture_type TEXT NOT NULL,
    PRIMARY KEY (fable_id, floor)
  );
  `,
  `
  ALTER TABLE fables ADD COLUMN revision INTEGER NOT NULL DEFAULT 1;
  ALTER TABLE fables ADD COLUMN last_save TEXT;
  `,
  `
  CREATE TABLE settings (
    name TEXT PRIMARY KEY NOT NULL,
    value TEXT NOT NULL
  );
  INSERT INTO settings (name, value) VALUES ('new_accounts', 'invited');
  CREATE TABLE audit_log (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    at INTEGER NOT NULL,
    admin TEXT NOT NULL,
    action TEXT NOT NULL,
    about TEXT,
    value_before TEXT,
    value_after TEXT
  );
  `,
  `
  CREATE TABLE invites (
    id TEXT PRIMARY KEY NOT NULL,
    email TEXT NOT NULL,
    sent_by TEXT NOT NULL,
    sent_at INTEGER NOT NULL,
    expires_at INTEGER NOT NULL,
    outcome TEXT,
    account_id TEXT REFERENCES users(id) ON DELETE SET NULL DEFERRABLE INITIALLY DEFERRED,
    made_account INTEGER NOT NULL DEFAULT 0,
    offered_to TEXT REFERENCES users(id) ON DELETE SET NULL
  );
  CREATE UNIQUE INDEX unused_invites ON invites(email) WHERE outcome IS NULL;
  CREATE INDEX invites_by_account ON invites(account_id);
  `,
  `
  ALTER TABLE users ADD COLUMN is_blocked INTEGER NOT NULL DEFAULT 0;
  ALTER TABLE users ADD COLUMN last_seen_at INTEGER;
  `,
  `
  ALTER TABLE users ADD COLUMN is_admin INTEGER NOT NULL DEFAULT 0;
  `,
  `
  INSERT INTO settings (name, value) VALUES ('sign_in', 'on');
  ALTER TABLE users ADD COLUMN is_exception INTEGER NOT NULL DEFAULT 0;
  ALTER TABLE audit_log ADD COLUMN signed_out INTEGER;
  `,
];

const OTHER_TRANSACTION_MS = 5;

const versionSchema = z.object({ user_version: z.number() });
const openDatabases = new Map<string, Promise<DatabaseSync>>();
let changesWaiting = 0;
let lastTurn: Promise<unknown> = Promise.resolve();

export async function db(): Promise<DatabaseSync> {
  const folder = dataFolder();
  const database = openDatabases.get(folder) ?? openDatabase(folder);
  openDatabases.set(folder, database);
  try {
    return await database;
  } catch (error) {
    openDatabases.delete(folder);
    throw error;
  }
}

export async function writeAlone<Result>(write: (database: DatabaseSync) => Result): Promise<Result> {
  const database = await db();
  changesWaiting += 1;
  try {
    return await writeOnceFree(database, write);
  } finally {
    changesWaiting -= 1;
  }
}

export async function transactAlone<Result>(work: (database: DatabaseSync) => Result): Promise<Result> {
  return writeAlone((database) => transact(database, () => work(database)));
}

export async function takeTurnAfterChanges(begin: () => Promise<void>): Promise<void> {
  const turnBefore = lastTurn;
  const { promise, resolve } = Promise.withResolvers<null>();
  lastTurn = promise;
  try {
    await turnBefore;
    await waitUntilFree(await db());
    await begin();
  } finally {
    setTimeout(resolve, OTHER_TRANSACTION_MS, null);
  }
}

export async function closeDatabases(): Promise<void> {
  const databases = await Promise.all(openDatabases.values());
  openDatabases.clear();
  for (const database of databases) {
    database.close();
  }
}

async function writeOnceFree<Result>(
  database: DatabaseSync,
  write: (database: DatabaseSync) => Result,
): Promise<Result> {
  if (!database.isTransaction) {
    return write(database);
  }
  await pause(OTHER_TRANSACTION_MS);
  return writeOnceFree(database, write);
}

async function waitUntilFree(database: DatabaseSync): Promise<void> {
  if (changesWaiting > 0 || database.isTransaction) {
    await pause(OTHER_TRANSACTION_MS);
    await waitUntilFree(database);
  }
}

async function openDatabase(folder: string): Promise<DatabaseSync> {
  await mkdir(folder, { recursive: true });
  const database = new DatabaseSync(path.join(folder, "floorfable.db"));
  database.exec("PRAGMA busy_timeout = 5000; PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;");
  migrate(database);
  return database;
}

function migrate(database: DatabaseSync): void {
  if (versionOf(database) >= MIGRATIONS.length) {
    return;
  }
  transact(database, () => {
    for (const migration of MIGRATIONS.slice(versionOf(database))) {
      database.exec(migration);
    }
    database.exec(`PRAGMA user_version = ${MIGRATIONS.length}`);
  });
}

function transact<Result>(database: DatabaseSync, work: () => Result): Result {
  database.exec("BEGIN IMMEDIATE");
  try {
    const result = work();
    database.exec("COMMIT");
    return result;
  } catch (error) {
    database.exec("ROLLBACK");
    throw error;
  }
}

function versionOf(database: DatabaseSync): number {
  return versionSchema.parse(database.prepare("PRAGMA user_version").get()).user_version;
}
