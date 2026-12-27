import { setTimeout as pause } from "node:timers/promises";

import { sql } from "kysely";
import type { RawBuilder } from "kysely";
import { expect, vi } from "vitest";

import { currentDatabase } from "../server/current-database.ts";
import { openDatabase } from "../server/database.ts";
import { requireSetting } from "../server/env.ts";

type Act<Answer> = () => Promise<Answer>;

const LONG_ENOUGH_TO_READ_MS = 300;

export async function overlap<First, Second>(
  heldUp: RawBuilder<unknown>,
  first: Act<First>,
  second: Act<Second>,
): Promise<[First, Second]> {
  const other = openDatabase(requireSetting("DATABASE_URL"), { connections: 1 });
  const holder = await other.startTransaction().execute();
  let started: [Promise<First>, Promise<Second>];
  try {
    await heldUp.execute(holder);
    const before = first();
    await waitForWaiting(1);
    const after = second();
    await waitForWaiting(2);
    started = [before, after];
  } finally {
    await holder.rollback().execute();
    await other.destroy();
  }
  return Promise.all(started);
}

export async function pileUp<Answer>(heldUp: RawBuilder<unknown>, acts: Act<Answer>[]): Promise<Answer[]> {
  const other = openDatabase(requireSetting("DATABASE_URL"), { connections: 1 });
  const holder = await other.startTransaction().execute();
  await heldUp.execute(holder);
  const started = acts.map(async (act) => act());
  await pause(LONG_ENOUGH_TO_READ_MS);
  await holder.rollback().execute();
  await other.destroy();
  return Promise.all(started);
}

async function waitForWaiting(amount: number): Promise<void> {
  await vi.waitFor(async () => expect(countWaiting()).resolves.toBe(amount), { timeout: 20_000, interval: 5 });
}

async function countWaiting(): Promise<number> {
  const { rows } = await sql<{ waiting: number }>`
    SELECT count(*) AS waiting FROM pg_stat_activity
    WHERE datname = current_database() AND wait_event_type = 'Lock'
  `.execute(currentDatabase());
  return rows[0]?.waiting ?? 0;
}
