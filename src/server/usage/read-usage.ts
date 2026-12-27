import { sql } from "kysely";

import type { UsageQuestion, UsageReply } from "../../lib/usage.ts";
import { currentDatabase } from "../current-database.ts";
import { countNewcomers } from "./count-newcomers.ts";
import { countUses } from "./count-uses.ts";
import { judgeReadings } from "./judge-readings.ts";
import { findLeftOut, isIn } from "./left-out.ts";
import type { LeftOut } from "./left-out.ts";
import { findPeriod } from "./period.ts";
import { sumSpending } from "./sum-spending.ts";

export async function readUsage({ period: choice, leavesOutAdmins }: UsageQuestion): Promise<UsageReply> {
  const firstEvent = await findFirstEvent();
  const period = findPeriod(choice, new Date(), firstEvent);
  const leftOut = await findLeftOut(leavesOutAdmins);
  const { readings, homesRead } = await judgeReadings(period, leftOut);
  return {
    period: choice,
    leavesOutAdmins,
    weeks: period.weeks,
    recordedSince: firstEvent && firstEvent > period.from ? firstEvent.setUTCHours(0, 0, 0, 0) : null,
    costs: { ...(await sumSpending(period, leftOut)), homesRead },
    uses: await countUses(period, leftOut),
    newcomers: await countNewcomers(period, leftOut),
    readings,
    storedBytes: await sumStored(leftOut),
  };
}

async function findFirstEvent(): Promise<Date | null> {
  const { rows } = await sql<{ at: Date | null }>`SELECT min(at) AS at FROM usage_events`.execute(currentDatabase());
  return rows[0]?.at ?? null;
}

async function sumStored(leftOut: LeftOut): Promise<UsageReply["storedBytes"]> {
  const isLeftOut = isIn(leftOut, sql`user_id`);
  const { rows } = await sql<UsageReply["storedBytes"]>`
    SELECT coalesce(sum(size) FILTER (WHERE NOT ${isLeftOut}), 0) AS shown,
      coalesce(sum(size) FILTER (WHERE ${isLeftOut}), 0) AS "leftOut"
    FROM pictures WHERE is_stored AND NOT is_lost
  `.execute(currentDatabase());
  return rows[0] ?? { shown: 0, leftOut: 0 };
}
