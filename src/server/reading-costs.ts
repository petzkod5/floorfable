import { sql } from "kysely";

import type { CostOfMonth, Costs } from "../lib/people.ts";
import { currentDatabase } from "./current-database.ts";

type MonthRow = CostOfMonth & { userId: string | null; isThisMonth: boolean };
type AllCosts = { month: Date; everyone: Costs; deleted: Costs; of: (id: string) => Costs };

export const HAS_NO_PRICE = sql<boolean>`(dollars IS NULL AND coalesce(lease_until <= clock_timestamp(), true))`;
export const COST_COLUMNS = sql`
  coalesce(sum(dollars), 0) AS dollars, count(*) FILTER (WHERE ${HAS_NO_PRICE}) AS "withoutPrice"
`;

export async function sumCosts(): Promise<AllCosts> {
  const month = startOfMonth(new Date());
  const rows = await sumByPerson(month);
  const byPerson = Map.groupBy(rows, ({ userId }) => userId);
  const costsOf = (id: string | null): Costs => addUp(byPerson.get(id) ?? []);
  return { month, everyone: addUp(rows), deleted: costsOf(null), of: costsOf };
}

async function sumByPerson(month: Date): Promise<MonthRow[]> {
  const { rows } = await sql<MonthRow>`
    SELECT user_id AS "userId", asked_at >= ${month} AS "isThisMonth", ${COST_COLUMNS}
    FROM claude_calls WHERE asked_at >= ${startOfMonth(month, -1)} GROUP BY 1, 2
  `.execute(currentDatabase());
  return rows;
}

export function startOfMonth(at: Date, later = 0): Date {
  return new Date(Date.UTC(at.getUTCFullYear(), at.getUTCMonth() + later));
}

function addUp(rows: MonthRow[]): Costs {
  return {
    thisMonth: addMonth(rows.filter(({ isThisMonth }) => isThisMonth)),
    lastMonth: addMonth(rows.filter(({ isThisMonth }) => !isThisMonth)),
  };
}

function addMonth(rows: MonthRow[]): CostOfMonth {
  return {
    dollars: rows.reduce((sum, { dollars }) => sum + dollars, 0),
    withoutPrice: rows.reduce((sum, { withoutPrice }) => sum + withoutPrice, 0),
  };
}
