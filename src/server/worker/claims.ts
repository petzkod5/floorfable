import { sql } from "kysely";
import type { RawBuilder } from "kysely";

import { currentDatabase } from "../current-database.ts";
import { reportProblem } from "./report-problem.ts";
import { rest } from "./rest.ts";

export type Claim = { on: "reading_tasks" | "questions" | "assistant_messages" | "designs"; claim: string };

const NEXT_LOOK_MS = 1000;
const RENEWED_EVERY_MS = 15_000;

export const NEW_LEASE = sql<Date>`clock_timestamp() + interval '1 minute'`;

export const CALLS_UNDER_WAY = sql<number>`(
  SELECT count(*) FROM (
    SELECT claim FROM questions WHERE claim IS NOT NULL AND lease_until > clock_timestamp()
    UNION
    SELECT claim FROM assistant_messages WHERE claim IS NOT NULL AND lease_until > clock_timestamp()
    UNION
    SELECT claim FROM designs WHERE claim IS NOT NULL AND lease_until > clock_timestamp()
    UNION
    SELECT claim FROM claude_calls WHERE claim IS NOT NULL AND lease_until > clock_timestamp()
  ) AS claims
)`;

export function isHeld(alias: string, claim: string): RawBuilder<boolean> {
  const [held, leaseUntil] = [sql.ref(`${alias}.claim`), sql.ref(`${alias}.lease_until`)];
  return sql<boolean>`${held} = ${claim} AND ${leaseUntil} > clock_timestamp()`;
}

export async function whileClaimed(claimed: Claim, work: (cancelled: AbortSignal) => Promise<void>): Promise<void> {
  const cancelled = new AbortController();
  const isDone = new AbortController();
  const keeping = keep(claimed, cancelled, isDone.signal);
  try {
    await work(cancelled.signal);
  } finally {
    isDone.abort();
    await keeping;
    await letGo(claimed);
  }
}

async function keep(claimed: Claim, cancelled: AbortController, isDone: AbortSignal): Promise<void> {
  let renewedAt = performance.now();
  for await (const now of everySecond(isDone)) {
    if (isDone.aborted || cancelled.signal.aborted) {
      return;
    }
    try {
      if (now - renewedAt >= RENEWED_EVERY_MS) {
        await renew(claimed);
        renewedAt = now;
      }
      if (await isCancelled(claimed)) {
        cancelled.abort();
      }
    } catch (error) {
      reportProblem("A lease couldn't be looked after", error);
    }
  }
}

async function* everySecond(isDone: AbortSignal): AsyncGenerator<number> {
  while (!isDone.aborted) {
    yield aSecondLater(isDone);
  }
}

async function aSecondLater(isDone: AbortSignal): Promise<number> {
  await rest(NEXT_LOOK_MS, isDone);
  return performance.now();
}

async function renew({ on, claim }: Claim): Promise<void> {
  await sql`
    UPDATE ${sql.table(on)} AS held SET lease_until = ${NEW_LEASE} WHERE ${isHeld("held", claim)}
  `.execute(currentDatabase());
  if (on !== "reading_tasks") {
    await sql`UPDATE claude_calls SET lease_until = ${NEW_LEASE} WHERE claim = ${claim}`.execute(currentDatabase());
  }
}

async function isCancelled({ on, claim }: Claim): Promise<boolean> {
  if (on === "assistant_messages") {
    return isStopped(claim);
  }
  const row = await currentDatabase().selectFrom(on).select("state").where("claim", "=", claim).executeTakeFirst();
  return on === "reading_tasks" ? row === undefined : row?.state === "cancelled";
}

async function isStopped(claim: string): Promise<boolean> {
  const message = await currentDatabase()
    .selectFrom("assistant_messages")
    .select("state")
    .where("claim", "=", claim)
    .executeTakeFirst();
  return message?.state !== "asking";
}

async function letGo({ on, claim }: Claim): Promise<void> {
  if (on === "assistant_messages") {
    await currentDatabase()
      .updateTable("assistant_messages")
      .set({ claim: null, lease_until: null })
      .where("claim", "=", claim)
      .where("state", "=", "stopped")
      .execute();
  }
  if (on === "questions" || on === "designs") {
    await currentDatabase()
      .updateTable(on)
      .set({ claim: null, lease_until: null })
      .where("claim", "=", claim)
      .where("state", "=", "cancelled")
      .execute();
  }
}
