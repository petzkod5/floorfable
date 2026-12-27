import { sql } from "kysely";

import type { Feature, Spending, UsageCosts } from "../../lib/usage.ts";
import { currentDatabase } from "../current-database.ts";
import { COST_COLUMNS, HAS_NO_PRICE } from "../reading-costs.ts";
import { isIn } from "./left-out.ts";
import type { LeftOut } from "./left-out.ts";
import { isWithin, weekOf } from "./period.ts";
import type { Period } from "./period.ts";

type SpendingRow = Spending & {
  isLeftOut: boolean;
  isRecorded: boolean;
  feature: Feature | null;
  model: string;
  week: number;
};
type Part = UsageCosts["parts"][number];

const ASKED_AT = sql<Date>`asked_at`;

export async function sumSpending(period: Period, leftOut: LeftOut): Promise<Omit<UsageCosts, "homesRead">> {
  const rows = await sumByWeek(period, leftOut);
  const shown = rows.filter((row) => !row.isLeftOut);
  const byPart = Map.groupBy(shown, ({ feature, model }) => `${feature} ${model}`);
  const parts = [...byPart.values()].flatMap((ofPart) => describePart(ofPart, period));
  const { dollars, withoutPrice } = addUp(rows.filter((row) => row.isLeftOut));
  return {
    shown: addUp(shown),
    leftOut: { dollars, withoutPrice },
    forPlans: addUp(shown.filter(({ feature, isRecorded }) => isRecorded && feature !== "design")),
    parts: parts.toSorted(compareParts),
  };
}

async function sumByWeek(period: Period, leftOut: LeftOut): Promise<SpendingRow[]> {
  const { rows } = await sql<SpendingRow>`
    SELECT ${isIn(leftOut, sql`user_id`)} AS "isLeftOut", feature, coalesce(answered_by, model) AS model,
      ${weekOf(ASKED_AT, period)} AS week, asked_at >= ${period.recordedFrom} AS "isRecorded", ${COST_COLUMNS}, count(*) AS calls,
      count(*) FILTER (WHERE outcome = 'cancelled') AS cancelled,
      count(*) FILTER (WHERE outcome NOT IN ('answered', 'cancelled') OR (outcome IS NULL AND ${HAS_NO_PRICE})) AS failed,
      count(*) FILTER (WHERE dollars IS NULL AND NOT ${HAS_NO_PRICE}) AS "underWay"
    FROM claude_calls WHERE ${isWithin(ASKED_AT, period)} GROUP BY 1, 2, 3, 4, 5
  `.execute(currentDatabase());
  return rows;
}

function describePart(rows: SpendingRow[], { weeks }: Period): Part[] {
  const byWeek = Map.groupBy(rows, ({ week }) => week);
  return rows.slice(0, 1).map(({ feature, model }) => ({
    feature,
    model,
    total: addUp(rows),
    byWeek: weeks.map((_, index) => addUp(byWeek.get(index) ?? [])),
  }));
}

function compareParts({ total: one }: Part, { total: other }: Part): number {
  return other.dollars - one.dollars || other.calls - one.calls;
}

function addUp(rows: Spending[]): Spending {
  const sumOf = (name: keyof Spending): number => rows.reduce((sum, row) => sum + row[name], 0);
  return {
    dollars: sumOf("dollars"),
    calls: sumOf("calls"),
    failed: sumOf("failed"),
    cancelled: sumOf("cancelled"),
    underWay: sumOf("underWay"),
    withoutPrice: sumOf("withoutPrice"),
  };
}
