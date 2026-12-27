import { CALLS_IN_A_ROW } from "../../lib/assistant/conversation.ts";
import type { NewMessage } from "../../lib/assistant/conversation.ts";
import type { BUSY } from "../../lib/auth-messages.ts";
import { currentDatabase } from "../current-database.ts";
import { isAt } from "../fables.ts";
import { writeWhileSignedIn } from "../people.ts";
import type { SignedInUser } from "../people.ts";
import { endForgotten } from "./end-forgotten.ts";
import { firstExchange } from "./first-exchange.ts";
import type { Earlier } from "./first-exchange.ts";

export type NotStarted = "gone" | "unfinished" | "signed-out" | typeof BUSY;
type Place = { userId: string; fableId: string };

const MOST_REMEMBERED = 10;

export async function startMessage(user: SignedInUser, message: NewMessage): Promise<"started" | NotStarted> {
  return writeWhileSignedIn(user, async () => {
    const place = { userId: user.id, fableId: message.fable };
    await endForgotten(user.id);
    if (await isKnown(place, message.id)) {
      return "started";
    }
    if (!(await isOwn(place))) {
      return "gone";
    }
    if (await isAnswering(place)) {
      return "unfinished";
    }
    await endPaused(place);
    await addMessage(user, message, await readEarlier(place));
    return "started";
  });
}

async function isOwn({ userId, fableId }: Place): Promise<boolean> {
  const fable = await currentDatabase()
    .selectFrom("fables")
    .select("id")
    .where(isAt({ userId, id: fableId }))
    .executeTakeFirst();
  return fable !== undefined;
}

async function isKnown({ userId, fableId }: Place, id: string): Promise<boolean> {
  const known = await currentDatabase()
    .selectFrom("assistant_messages")
    .select("id")
    .where("user_id", "=", userId)
    .where("fable_id", "=", fableId)
    .where("id", "=", id)
    .executeTakeFirst();
  return known !== undefined;
}

async function isAnswering({ userId, fableId }: Place): Promise<boolean> {
  const unfinished = await currentDatabase()
    .selectFrom("assistant_messages")
    .select("id")
    .where("user_id", "=", userId)
    .where("fable_id", "=", fableId)
    .where("state", "in", ["waiting", "asking", "acting"])
    .executeTakeFirst();
  return unfinished !== undefined;
}

async function endPaused({ userId, fableId }: Place): Promise<void> {
  await currentDatabase()
    .updateTable("assistant_messages")
    .set({ state: "stopped", exchange: "[]", wanted: "[]" })
    .where("user_id", "=", userId)
    .where("fable_id", "=", fableId)
    .where("state", "=", "paused")
    .execute();
}

async function readEarlier({ userId, fableId }: Place): Promise<Earlier[]> {
  const latestFirst = await currentDatabase()
    .selectFrom("assistant_messages")
    .select(["words", "answer", "steps"])
    .where("user_id", "=", userId)
    .where("fable_id", "=", fableId)
    .orderBy("asked_at", "desc")
    .orderBy("id")
    .limit(MOST_REMEMBERED)
    .execute();
  return latestFirst.toReversed();
}

async function addMessage(user: SignedInUser, message: NewMessage, earlier: Earlier[]): Promise<void> {
  await currentDatabase()
    .insertInto("assistant_messages")
    .values({
      user_id: user.id,
      id: message.id,
      fable_id: message.fable,
      session_id: user.sessionId,
      words: message.words,
      calls_allowed: CALLS_IN_A_ROW,
      exchange: JSON.stringify(firstExchange(message, earlier)),
    })
    .execute();
}
