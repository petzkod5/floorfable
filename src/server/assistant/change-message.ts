import type { Selectable, UpdateObject } from "kysely";
import { sql } from "kysely";

import type { BUSY } from "../../lib/auth-messages.ts";
import type { AssistantTables } from "../assistant-tables.ts";
import { currentDatabase } from "../current-database.ts";
import { writeWhileSignedIn } from "../people.ts";
import type { SignedInUser } from "../people.ts";
import type { Tables } from "../tables.ts";
import { endForgotten } from "./end-forgotten.ts";

export type StoredMessage = Selectable<AssistantTables["assistant_messages"]>;
type Changes = UpdateObject<Tables, "assistant_messages">;
export type Refusal = "gone" | "outdated" | "unfinished" | "signed-out" | typeof BUSY;

export async function changeOwnMessage(
  user: SignedInUser,
  id: string,
  change: (message: StoredMessage) => Changes | "known" | Refusal,
): Promise<"changed" | Refusal> {
  return writeWhileSignedIn(user, async () => {
    await endForgotten(user.id);
    const message = await currentDatabase()
      .selectFrom("assistant_messages")
      .selectAll()
      .where("user_id", "=", user.id)
      .where("id", "=", id)
      .forUpdate()
      .executeTakeFirst();
    const changes = message ? change(message) : "gone";
    if (typeof changes === "string") {
      return changes === "known" ? "changed" : changes;
    }
    await currentDatabase()
      .updateTable("assistant_messages")
      .set({ ...changes, since: sql<Date>`clock_timestamp()` })
      .where("user_id", "=", user.id)
      .where("id", "=", id)
      .execute();
    return "changed";
  });
}
