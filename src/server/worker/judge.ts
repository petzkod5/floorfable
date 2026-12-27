import { foundHomeSchema, hasFloors } from "../../lib/floors.ts";
import type { FoundHome } from "../../lib/floors.ts";
import { canBeBuilt, looksWrong } from "../../lib/plan/judge-reading.ts";
import { rawPlanSchema } from "../../lib/plan/schema.ts";
import type { RawPlan } from "../../lib/plan/schema.ts";
import { currentDatabase } from "../current-database.ts";
import type { QuestionKind } from "../reading-tables.ts";

export type Content = RawPlan | FoundHome;
type Judgement = { isUsable: boolean; isReusable: boolean; needsSecondLook: boolean };

export function judge(content: Content): Judgement {
  if ("floors" in content) {
    return { isUsable: true, isReusable: hasFloors(content), needsSecondLook: false };
  }
  const isUsable = canBeBuilt(content);
  const needsSecondLook = looksWrong(content);
  return { isUsable, isReusable: isUsable && !needsSecondLook, needsSecondLook };
}

export async function findSavedAnswer(userId: string, kind: QuestionKind, key: string): Promise<string | null> {
  const saved = await currentDatabase()
    .selectFrom("answers")
    .select(["id", "content"])
    .where("user_id", "=", userId)
    .where("key", "=", key)
    .where("is_reusable", "=", true)
    .orderBy("asked_at", "desc")
    .limit(1)
    .executeTakeFirst();
  const { data: content } = (kind === "search" ? foundHomeSchema : rawPlanSchema).safeParse(saved?.content);
  return saved && content && judge(content).isReusable ? saved.id : null;
}
