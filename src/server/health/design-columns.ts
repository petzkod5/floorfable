import type { DesignTables } from "../design-tables.ts";
import type { ColumnsOf } from "./columns-of.ts";

export const DESIGN_COLUMNS: ColumnsOf<DesignTables> = {
  taste_profiles: {
    fable_id: true,
    answers: true,
    designed_with: true,
    updated_at: true,
  },
  designs: {
    user_id: true,
    id: true,
    session_id: true,
    state: true,
    step: true,
    problem: true,
    claim: true,
    lease_until: true,
    asked_at: true,
    asking_since: true,
  },
  design_papers: {
    user_id: true,
    design_id: true,
    fable_id: true,
    design_order: true,
    result: true,
  },
};
