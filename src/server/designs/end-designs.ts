import { sql } from "kysely";
import type { RawBuilder } from "kysely";

import type { DesignProblem } from "../../lib/design/design.ts";
import { currentDatabase } from "../current-database.ts";
import type { UsageEvent } from "../usage/record-use.ts";

type DesignEnd = { state: "done" | "cancelled" } | { state: "failed"; problem: DesignProblem };
type EndedDesign = { userId: string; fableId: string | null; at: Date; seconds: number | null };

export async function endDesigns(which: RawBuilder<boolean>, end: DesignEnd, events: UsageEvent[]): Promise<void> {
  const { state } = end;
  const problem = end.state === "failed" ? end.problem : null;
  const letGo = state === "cancelled" ? sql`` : sql`, claim = NULL, lease_until = NULL`;
  const { rows } = await sql<EndedDesign>`
    UPDATE designs AS design SET state = ${state}, problem = ${problem} ${letGo}
    WHERE ${which}
    RETURNING design.user_id AS "userId", clock_timestamp() AS at,
      round(extract(epoch FROM clock_timestamp() - design.asking_since), 1)::float8 AS seconds,
      (
        SELECT paper.fable_id FROM design_papers AS paper
        WHERE paper.user_id = design.user_id AND paper.design_id = design.id
      ) AS "fableId"
  `.execute(currentDatabase());
  events.push(
    ...rows.map(({ seconds, ...design }): UsageEvent => {
      const isTimeOfDesign = problem !== "interrupted";
      const what = { name: "design-ended" as const, result: state, problem, seconds: isTimeOfDesign ? seconds : null };
      return { ...design, what };
    }),
  );
}
