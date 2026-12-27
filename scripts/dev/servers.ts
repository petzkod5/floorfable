import { sql } from "kysely";
import { DatabaseError } from "pg";

import { openDatabase } from "../../src/server/database.ts";
import { createBucket } from "../../src/server/storage.ts";

export type Settings = Record<"DATABASE_URL" | `S3_${string}`, string>;

const POSTGRES = "postgres://floorfable:floorfable@127.0.0.1:15432";
const RUSTFS = "http://127.0.0.1:15433";
const RUSTFS_KEY = { accessKeyId: "floorfable", secretAccessKey: "floorfable" };
const REGION = "us-east-1";
const DUPLICATE_DATABASE = "42P04";
const CREATED_MEANWHILE = "23505";
const EXISTING = new Set<string | undefined>([DUPLICATE_DATABASE, CREATED_MEANWHILE]);
const PATIENCE_MS = 2000;

export async function areAnswering(): Promise<boolean> {
  const answers = await Promise.allSettled([askPostgres("SELECT 1"), askRustfs()]);
  return answers.every(({ status }) => status === "fulfilled");
}

export async function prepareServers(name: string): Promise<Settings> {
  await Promise.all([
    createDatabase(name),
    createBucket({ endpoint: RUSTFS, region: REGION, bucket: name, ...RUSTFS_KEY }),
  ]);
  return {
    DATABASE_URL: `${POSTGRES}/${name}`,
    S3_ENDPOINT: RUSTFS,
    S3_REGION: REGION,
    S3_BUCKET: name,
    S3_ACCESS_KEY_ID: RUSTFS_KEY.accessKeyId,
    S3_SECRET_ACCESS_KEY: RUSTFS_KEY.secretAccessKey,
  };
}

async function createDatabase(name: string): Promise<void> {
  try {
    await askPostgres(`CREATE DATABASE "${name}"`);
  } catch (error) {
    if (!(error instanceof DatabaseError) || !EXISTING.has(error.code)) {
      throw error;
    }
  }
}

async function askPostgres(question: string): Promise<void> {
  const server = openDatabase(`${POSTGRES}/postgres`, { connections: 1 });
  try {
    await sql.raw(question).execute(server);
  } finally {
    await server.destroy();
  }
}

async function askRustfs(): Promise<void> {
  const { ok } = await fetch(`${RUSTFS}/health/ready`, { signal: AbortSignal.timeout(PATIENCE_MS) });
  if (!ok) {
    throw new Error("RustFS isn't ready yet.");
  }
}
