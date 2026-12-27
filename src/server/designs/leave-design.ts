import { sql } from "kysely";

import type { BUSY } from "../../lib/auth-messages.ts";
import { currentDatabase } from "../current-database.ts";
import type { SignedInUser } from "../people.ts";
import { changeOwnDesigns } from "./change-designs.ts";
import { endDesigns } from "./end-designs.ts";

export async function leaveDesign(user: SignedInUser, id: string): Promise<"left" | "signed-out" | typeof BUSY> {
  return changeOwnDesigns(user, async (events): Promise<"left"> => {
    const isOpen = sql<boolean>`design.user_id = ${user.id} AND design.id = ${id}
      AND design.state IN ('waiting', 'asking')`;
    await endDesigns(isOpen, { state: "cancelled" }, events);
    await currentDatabase()
      .insertInto("designs")
      .values({ user_id: user.id, id, session_id: user.sessionId, state: "cancelled" })
      .onConflict((conflict) => conflict.columns(["user_id", "id"]).doNothing())
      .execute();
    await currentDatabase()
      .deleteFrom("design_papers")
      .where("user_id", "=", user.id)
      .where("design_id", "=", id)
      .execute();
    return "left";
  });
}
