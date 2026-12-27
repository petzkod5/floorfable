import type { DesignState } from "../../lib/design/design.ts";
import { currentDatabase } from "../current-database.ts";
import { areReadingsPaused } from "../readings/are-readings-paused.ts";
import { changeDesignsOf } from "./change-designs.ts";

type Address = { userId: string; id: string };

export async function readDesignState({ userId, id }: Address): Promise<DesignState | null> {
  const found = await changeDesignsOf(userId, async () =>
    currentDatabase()
      .selectFrom("designs")
      .leftJoin("design_papers", (join) =>
        join.onRef("design_papers.user_id", "=", "designs.user_id").onRef("design_id", "=", "id"),
      )
      .select(["state", "step", "problem", "result"])
      .where("designs.user_id", "=", userId)
      .where("id", "=", id)
      .executeTakeFirst(),
  );
  if (found === undefined || found === "no-account" || found.state === "cancelled") {
    return null;
  }
  const { state, step, problem, result: design } = found;
  return state === "done" && design === null
    ? null
    : { state, step, problem, design, isPaused: await areReadingsPaused() };
}
