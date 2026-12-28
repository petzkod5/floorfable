import type { Message } from "../../lib/assistant/conversation.ts";
import { currentDatabase } from "../current-database.ts";
import { endForgotten } from "./end-forgotten.ts";

const MOST_SHOWN = 100;
const SHOWN = ["id", "words", "state", "round", "wanted", "steps", "answer", "problem"] as const;

export async function readMessage(userId: string, id: string): Promise<Message | null> {
  await endForgotten(userId);
  const message = await currentDatabase()
    .selectFrom("assistant_messages")
    .select(SHOWN)
    .where("user_id", "=", userId)
    .where("id", "=", id)
    .executeTakeFirst();
  return message ?? null;
}

export async function readConversation(userId: string, fableId: string): Promise<Message[]> {
  await endForgotten(userId);
  const latestFirst = await currentDatabase()
    .selectFrom("assistant_messages")
    .select(SHOWN)
    .where("user_id", "=", userId)
    .where("fable_id", "=", fableId)
    .orderBy("asked_at", "desc")
    .orderBy("id")
    .limit(MOST_SHOWN)
    .execute();
  return latestFirst.toReversed();
}

export async function forgetConversation(userId: string, fableId: string): Promise<void> {
  await currentDatabase()
    .deleteFrom("assistant_messages")
    .where("user_id", "=", userId)
    .where("fable_id", "=", fableId)
    .execute();
}
