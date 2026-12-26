import { AsyncLocalStorage } from "node:async_hooks";

import type { Transaction } from "kysely";
import { DatabaseError } from "pg";

import { openDatabase } from "./database.ts";
import type { Database } from "./database.ts";
import { requireSetting } from "./env.ts";
import type { Tables } from "./tables.ts";

type Shared = { transaction: Transaction<Tables> | null };

const DEADLOCK = "40P01";
const MOST_REPEATS = 3;

const shared = new AsyncLocalStorage<Shared | null>();
const pools = new Map<string, Database>();

export class ChangedMeanwhileError extends Error {
  override name = "ChangedMeanwhileError";
}

export function currentDatabase(): Database {
  return findTransaction() ?? poolFor("app", openDatabase);
}

export function poolFor(use: "app" | "auth", open: (address: string) => Database): Database {
  const address = requireSetting("DATABASE_URL");
  const name = `${use} ${address}`;
  const pool = pools.get(name) ?? open(address);
  pools.set(name, pool);
  return pool;
}

export async function transact<Result>(work: () => Promise<Result>): Promise<Result> {
  if (findTransaction()) {
    return work();
  }
  const begin = currentDatabase().transaction();
  return repeatIfUndone(async () => begin.execute(async (transaction) => shareTransaction(transaction, work)));
}

export async function shareTransaction<Result>(
  transaction: Transaction<Tables>,
  work: () => Promise<Result>,
): Promise<Result> {
  const open: Shared = { transaction };
  try {
    return await shared.run(open, work);
  } finally {
    open.transaction = null;
  }
}

export async function leaveTransaction<Result>(work: () => Promise<Result>): Promise<Result> {
  return shared.run(null, work);
}

export async function repeatIfUndone<Result>(run: () => Promise<Result>, repeats = MOST_REPEATS): Promise<Result> {
  try {
    return await run();
  } catch (error) {
    if (repeats === 0 || !wasUndoneForOthers(error)) {
      throw error;
    }
    return repeatIfUndone(run, repeats - 1);
  }
}

export async function closeDatabases(): Promise<void> {
  const databases = [...pools.values()];
  pools.clear();
  await Promise.all(databases.map(async (database) => database.destroy()));
}

function findTransaction(): Transaction<Tables> | null {
  return shared.getStore()?.transaction ?? null;
}

function wasUndoneForOthers(error: unknown): boolean {
  return error instanceof ChangedMeanwhileError || (error instanceof DatabaseError && error.code === DEADLOCK);
}
