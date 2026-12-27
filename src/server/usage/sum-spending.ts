import { sql } from "kysely";

import type { Feature, Spending, UsageCosts } from "../../lib/usage.ts";
import { currentDatabase } from "../current-database.ts";
import { COST_COLUMNS, HAS_NO_PRICE } from "../reading-costs.ts";
import { isIn } from "./left-out.ts";
import type { LeftOut } from "./left-out.ts";
import { isWithin, spanOf } from "./period.ts";
import type { Period } from "./period.ts";

type SpendingRow = Spending & {
  isLeftOut: boolean;
  isComplete: boolean;
  feature: Feature | null;
  model: string;
  span: number;
};
type Part = UsageCosts["parts"][number];

const ASKED_AT = sql<Date>`asked_at`;

export async function sumSpending(period: Period, leftOut: LeftOut): Promise<Omit<UsageCosts, "homesRead">> {
  const rows = await sumBySpan(period, leftOut);
  const shown = rows.filter((row) => !row.isLeftOut);
  const byPart = Map.groupBy(shown, ({ feature, model }) => `${feature} ${model}`);
  const parts = [...byPart.values()].flatMap((ofPart) => describePart(ofPart, period));
  const { dollars, withoutPrice } = addUp(rows.filter((row) => row.isLeftOut));
  return {
    shown: addUp(shown),
    leftOut: { dollars, withoutPrice },
    forPlans: addUp(shown.filter(({ feature, isComplete }) => isComplete && !isApartFromPlans(feature))),
    parts: parts.toSorted(compareParts),
  };
}

function isApartFromPlans(feature: Feature | null): boolean {
  return feature === "design" || feature === "assistant";
}

async function sumBySpan(period: Period, leftOut: LeftOut): Promise<SpendingRow[]> {
  const { rows } = await sql<SpendingRow>`
    SELECT ${isIn(leftOut, sql`user_id`)} AS "isLeftOut", feature, coalesce(answered_by, model) AS model,
      ${spanOf(ASKED_AT, period)} AS span, asked_at >= ${period.completeFrom} AS "isComplete", ${COST_COLUMNS}, count(*) AS calls,
      count(*) FILTER (WHERE outcome = 'cancelled') AS cancelled,
      count(*) FILTER (WHERE outcome NOT IN ('answered', 'cancelled') OR (outcome IS NULL AND ${HAS_NO_PRICE})) AS failed,
      count(*) FILTER (WHERE dollars IS NULL AND NOT ${HAS_NO_PRICE}) AS "underWay"
    FROM claude_calls WHERE ${isWithin(ASKED_AT, period)} GROUP BY 1, 2, 3, 4, 5
  `.execute(currentDatabase());
  return rows;
}

function describePart(rows: SpendingRow[], { spans }: Period): Part[] {
  const bySpan = Map.groupBy(rows, ({ span }) => span);
  return rows.slice(0, 1).map(({ feature, model }) => ({
    feature,
    model,
    total: addUp(rows),
    bySpan: spans.map((_, index) => addUp(bySpan.get(index) ?? [])),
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
