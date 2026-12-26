import { findFloorsReplySchema, readPlanReplySchema } from "../../lib/api-replies.ts";
import type { FindFloorsReply, ReadPlanReply } from "../../lib/api-replies.ts";
import { currentDatabase } from "../current-database.ts";

type Task = { userId: string; readingId: string; position: number };

export async function findTaskAnswer(task: Task): Promise<FindFloorsReply | ReadPlanReply | null> {
  const found = await currentDatabase()
    .selectFrom("reading_tasks")
    .innerJoin("answers", "answers.id", "reading_tasks.answer_id")
    .leftJoin("pictures", "pictures.id", "reading_tasks.picture_id")
    .select(["reading_tasks.kind", "answers.content", "pictures.id", "pictures.width", "pictures.height"])
    .where("reading_tasks.user_id", "=", task.userId)
    .where("reading_tasks.reading_id", "=", task.readingId)
    .where("reading_tasks.position", "=", task.position)
    .executeTakeFirst();
  if (!found) {
    return null;
  }
  const { kind, content, ...picture } = found;
  return kind === "search"
    ? findFloorsReplySchema.parse(content)
    : readPlanReplySchema.parse({ plan: content, picture });
}
