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
const NEVER: Amount = { people: 0, times: 0 };

export async function countUses(period: Period, leftOut: LeftOut): Promise<UseCount[]> {
  const { rows } = await sql<CountRow>`
    WITH events AS (
      SELECT name, user_id, ${spanOf(AT, period)} AS span FROM usage_events
      WHERE ${isWithin(AT, period)} AND NOT ${isIn(leftOut, sql`user_id`)}
    )
    SELECT name, span, count(DISTINCT user_id) AS people, count(*) AS times
    FROM events GROUP BY GROUPING SETS ((name), (name, span))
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
