import { randomUUID } from "node:crypto";

import { sql } from "kysely";

import { designOrderSchema } from "../../../lib/design/design.ts";
import type { Design, DesignOrder, DesignProblem, DesignStep } from "../../../lib/design/design.ts";
import { currentDatabase } from "../../current-database.ts";
import { changeDesignsOf } from "../../designs/change-designs.ts";
import { isHeld, NEW_LEASE } from "../claims.ts";
import type { TakenDesign } from "./take-design.ts";

export type Ending = { state: "done"; design: Design } | { state: "failed"; problem: DesignProblem };

export const FABLE_GONE: Ending = { state: "failed", problem: "fable-gone" };

export async function holdDesign({ claim }: TakenDesign): Promise<boolean> {
  const { rows } = await sql`
    SELECT 1 FROM designs AS design WHERE design.state = 'asking' AND ${isHeld("design", claim)} FOR UPDATE
  `.execute(currentDatabase());
  return rows.length > 0;
}

export async function readOrder({ userId, id }: TakenDesign): Promise<DesignOrder | null> {
  const paper = await currentDatabase()
    .selectFrom("design_papers")
    .select("design_order")
    .where("user_id", "=", userId)
    .where("design_id", "=", id)
    .executeTakeFirst();
  return paper ? designOrderSchema.parse(paper.design_order) : null;
}

export async function noteStep({ claim }: TakenDesign, step: DesignStep): Promise<void> {
  await sql`
    UPDATE designs AS design SET step = ${step} WHERE design.state = 'asking' AND ${isHeld("design", claim)}
  `.execute(currentDatabase());
}

export async function addCall({ claim, id, userId }: TakenDesign, model: string): Promise<string> {
  const call = { id: randomUUID(), user_id: userId, question_id: id, model, claim, lease_until: NEW_LEASE };
  await currentDatabase().insertInto("claude_calls").values(call).execute();
  return call.id;
}

export async function endDesign(taken: TakenDesign, wanted: Ending): Promise<string> {
  return changeDesignsOf(taken.userId, async () => {
    if (!(await holdDesign(taken))) {
      return "cancelled";
    }
    const isKept = wanted.state === "failed" || (await savePaper(taken, wanted.design));
    const ending = isKept ? wanted : FABLE_GONE;
    const problem = ending.state === "failed" ? ending.problem : null;
    await currentDatabase()
      .updateTable("designs")
      .set({ state: ending.state, problem, claim: null, lease_until: null })
      .where("claim", "=", taken.claim)
      .execute();
    return problem ?? "done";
  });
}

async function savePaper({ userId, id }: TakenDesign, design: Design): Promise<boolean> {
  const { numUpdatedRows } = await currentDatabase()
    .updateTable("design_papers")
    .set({ result: JSON.stringify(design) })
    .where("user_id", "=", userId)
    .where("design_id", "=", id)
    .executeTakeFirstOrThrow();
  return numUpdatedRows === 1n;
}
