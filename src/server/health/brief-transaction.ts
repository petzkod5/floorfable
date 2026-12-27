import { setTimeout as pause } from "node:timers/promises";

import { Kysely, PostgresDialect, sql } from "kysely";
import type { PostgresPool } from "kysely";
import type { Pool, PoolClient } from "pg";

import { currentDatabase, shareTransaction } from "../current-database.ts";
import { poolOf } from "../database.ts";
import { giveUpAfter } from "../give-up-after.ts";
import type { Tables } from "../tables.ts";

type Work<Result> = () => Promise<Result>;

const LONGEST_MS = 3000;
const LEFT_FOR_PEOPLE = 1;
const NEXT_LOOK_MS = 50;

export async function transactBriefly<Result>(work: Work<Result>): Promise<Result> {
  const tooLate = new AbortController();
  let waitsFor = "a free connection";
  const run = async (): Promise<Result> => {
    const pool = poolOf(currentDatabase());
    await waitForPlace(pool, tooLate.signal);
    waitsFor = "Postgres";
    return transactUntil(tooLate.signal, pool, work);
  };
  return giveUpAfter(LONGEST_MS, run(), () => {
    tooLate.abort();
    return new Error(`Waiting for ${waitsFor} took longer than ${LONGEST_MS / 1000} seconds.`);
  });
}

async function waitForPlace(pool: Pool, tooLate: AbortSignal): Promise<void> {
  if (pool.options.max - pool.totalCount + pool.idleCount <= LEFT_FOR_PEOPLE) {
    await pause(NEXT_LOOK_MS, null, { signal: tooLate });
    await waitForPlace(pool, tooLate);
  }
}

async function transactUntil<Result>(tooLate: AbortSignal, pool: Pool, work: Work<Result>): Promise<Result> {
  const { options } = pool;
  const connect = async (): Promise<PoolClient> => connectUntil(tooLate, pool);
  const hasty: PostgresPool = { options, connect, end: async () => pool.end() };
  const database = new Kysely<Tables>({ dialect: new PostgresDialect({ pool: hasty }) });
  return database.transaction().execute(async (transaction) =>
    shareTransaction(transaction, async () => {
      await limitWaiting();
      return work();
    }),
  );
}

async function connectUntil(tooLate: AbortSignal, pool: Pool): Promise<PoolClient> {
  const client = await pool.connect();
  const hangUp = (): void => client.release(true);
  if (tooLate.aborted) {
    hangUp();
    tooLate.throwIfAborted();
  }
  tooLate.addEventListener("abort", hangUp, { once: true });
  return client;
}

async function limitWaiting(): Promise<void> {
  await sql`
    SELECT set_config('lock_timeout', '1s', true), set_config('statement_timeout', '2s', true)
  `.execute(currentDatabase());
}
