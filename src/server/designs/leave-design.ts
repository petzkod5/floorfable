import { sql } from "kysely";

import type { BUSY } from "../../lib/auth-messages.ts";
import { currentDatabase } from "../current-database.ts";
import { writeWhileSignedIn } from "../people.ts";
import type { SignedInUser } from "../people.ts";

export async function leaveDesign(user: SignedInUser, id: string): Promise<"left" | "signed-out" | typeof BUSY> {
  return writeWhileSignedIn(user, async (): Promise<"left"> => {
    await sql`
      INSERT INTO designs AS design (user_id, id, session_id, state) VALUES (${user.id}, ${id}, ${user.sessionId}, 'cancelled')
      ON CONFLICT (user_id, id) DO UPDATE SET state = 'cancelled' WHERE design.state IN ('waiting', 'asking')
    `.execute(currentDatabase());
    await currentDatabase()
      .deleteFrom("design_papers")
      .where("user_id", "=", user.id)
      .where("design_id", "=", id)
      .execute();
    return "left";
  });
}
