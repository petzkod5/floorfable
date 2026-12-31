import type { CallToolResult } from "@modelcontextprotocol/server";

import { currentDatabase } from "../current-database.ts";
import { isAt } from "../fables.ts";
import { writeWhileSignedIn } from "../people.ts";
import { refuseMissing, refuseOutdated, refuseSave } from "./own-fable.ts";
import { answerCall } from "./tool.ts";
import type { Caller } from "./tool.ts";

export async function deleteOwn(
  { user }: Caller,
  { fable: id, revision }: { fable: string; revision: number },
): Promise<CallToolResult> {
  const answer = await writeWhileSignedIn(user, async () => {
    const database = currentDatabase();
    const isOwn = isAt({ userId: user.id, id });
    const fable = await database.selectFrom("fables").select("revision").where(isOwn).forUpdate().executeTakeFirst();
    if (!fable) {
      return refuseMissing();
    }
    if (fable.revision !== revision) {
      return refuseOutdated(fable.revision);
    }
    await database.deleteFrom("fables").where(isOwn).execute();
    return answerCall({ deleted: id });
  });
  return typeof answer === "string" ? refuseSave(answer) : answer;
}
