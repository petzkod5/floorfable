import type { ColumnType, Generated, JSONColumnType } from "kysely";

import type { FoundHome } from "../lib/floors.ts";
import type { RoofPlan } from "../lib/house/roof-plan.ts";
import type { RawPlan } from "../lib/plan/schema.ts";
import type { ReadingProblem } from "../lib/readings.ts";
import type { Feature } from "../lib/usage.ts";
import type { Outcome } from "./ai/calls.ts";
import type { Effort } from "./ai/claude.ts";

export type QuestionKind = "search" | "floor" | "again";
export type Look = 1 | 2;

type ReadingsTable = {
  user_id: string;
  id: string;
  kind: "search" | "home" | null;
  title: string | null;
  roof: JSONColumnType<RoofPlan | null, string | null, string | null>;
  fable_id: string | null;
  asked_at: Generated<Date>;
  ended_at: Date | null;
};

type ReadingTasksTable = {
  user_id: string;
  reading_id: string;
  position: number;
  kind: QuestionKind;
  name: string | null;
  storey: number | null;
  state: Generated<"waiting" | "preparing" | "prepared" | "done" | "failed">;
  problem: ReadingProblem | null;
  try_number: Generated<number>;
  session_id: string;
  upload_id: string | null;
  picture_id: string | null;
  question_id: string | null;
  answer_id: string | null;
  in_fable: Generated<boolean>;
  claim: string | null;
  lease_until: Date | null;
  waiting_since: Generated<Date>;
  preparing_since: Date | null;
  prepared_at: Date | null;
};

type TaskPagesTable = { user_id: string; reading_id: string; position: number; page: number; upload_id: string };

type QuestionsTable = {
  id: string;
  user_id: string;
  kind: QuestionKind;
  key: string | null;
  state: Generated<"waiting" | "asking" | "done" | "failed" | "cancelled">;
  look: Generated<Look>;
  first_answer_id: string | null;
  problem: ReadingProblem | null;
  claim: string | null;
  lease_until: Date | null;
  asking_since: Date | null;
};

type AnswersTable = {
  id: string;
  user_id: string;
  question_id: string;
  key: string;
  content: JSONColumnType<RawPlan | FoundHome>;
  asked_at: Date;
  is_reusable: boolean;
};

type ClaudeCallsTable = {
  id: string;
  user_id: string | null;
  question_id: string;
  feature: ColumnType<Feature | null, Feature, never>;
  model: string;
  effort: ColumnType<Effort | null, Effort, never>;
  answered_by: string | null;
  asked_at: Generated<Date>;
  ended_at: Date | null;
  outcome: Outcome | null;
  claim: string | null;
  lease_until: Date | null;
  input_tokens: number | null;
  cached_tokens: number | null;
  output_tokens: number | null;
  dollars: number | null;
};

type WorkerSeenTable = { is_only_row: Generated<boolean>; at: Date };

export type ReadingTables = {
  readings: ReadingsTable;
  reading_tasks: ReadingTasksTable;
  task_pages: TaskPagesTable;
  questions: QuestionsTable;
  answers: AnswersTable;
  claude_calls: ClaudeCallsTable;
  worker_seen: WorkerSeenTable;
};
