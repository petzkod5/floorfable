import { sql } from "kysely";

import { useNameSchema } from "../../lib/usage.ts";
import type { Amount, UseCount, UseName } from "../../lib/usage.ts";
import { currentDatabase } from "../current-database.ts";
import { isIn } from "./left-out.ts";
import type { LeftOut } from "./left-out.ts";
import { isWithin, spanOf } from "./period.ts";
import type { Period } from "./period.ts";
import type { Use } from "./use.ts";

type CountRow = Amount & { name: Use["name"]; span: number | null };

const AT = sql<Date>`at`;
const START_OF_DAY = sql<Date>`(day::timestamp AT TIME ZONE 'UTC')`;
const NEVER: Amount = { people: 0, times: 0 };

export async function countUses(period: Period, leftOut: LeftOut, leavesOutAdmins: boolean): Promise<UseCount[]> {
  const timesOnDay = sql.ref(leavesOutAdmins ? "times_without_admins" : "times");
  const { rows } = await sql<CountRow>`
    WITH uses AS (
      SELECT name, user_id, 1 AS times, true AS knows_people, ${spanOf(AT, period)} AS span FROM usage_events
      WHERE ${isWithin(AT, period)} AND NOT ${isIn(leftOut, sql`user_id`)}
      UNION ALL
      SELECT name, NULL, ${timesOnDay}, false, ${spanOf(START_OF_DAY, period)} FROM usage_days
      WHERE ${isWithin(START_OF_DAY, period)} AND ${timesOnDay} > 0
    )
    SELECT name, span, CASE WHEN bool_and(knows_people) THEN count(DISTINCT user_id) END AS people, sum(times) AS times
    FROM uses GROUP BY GROUPING SETS ((name), (name, span))
  `.execute(currentDatabase());
  const byName = Map.groupBy(rows, nameOnPage);
  return useNameSchema.options.map((name) => {
    const ofName = byName.get(name) ?? [];
    const amountIn = (span: number | null): Amount => toAmount(ofName.find((row) => row.span === span));
    return { name, total: amountIn(null), bySpan: period.spans.map((_, index) => amountIn(index)) };
  });
}

function nameOnPage({ name }: CountRow): UseName {
  return name;
}

function toAmount({ people, times }: Amount = NEVER): Amount {
  return { people, times };
}
