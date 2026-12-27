import type { Generated, JSONColumnType } from "kysely";

import type { Design, DesignOrder, DesignProblem, DesignStep } from "../lib/design/design.ts";
import type { Taste } from "../lib/design/taste.ts";

type TasteProfilesTable = {
  fable_id: string;
  answers: JSONColumnType<Taste>;
  designed_with: JSONColumnType<Taste | null, string | null, string | null>;
  updated_at: Generated<Date>;
};

type DesignsTable = {
  user_id: string;
  id: string;
  session_id: string;
  state: Generated<"waiting" | "asking" | "done" | "failed" | "cancelled">;
  step: DesignStep | null;
  problem: DesignProblem | null;
  claim: string | null;
  lease_until: Date | null;
  asked_at: Generated<Date>;
  asking_since: Date | null;
};

type DesignPapersTable = {
  user_id: string;
  design_id: string;
  fable_id: string;
  design_order: JSONColumnType<DesignOrder>;
  result: JSONColumnType<Design | null, string | null, string | null>;
};

export type DesignTables = {
  taste_profiles: TasteProfilesTable;
  designs: DesignsTable;
  design_papers: DesignPapersTable;
};
