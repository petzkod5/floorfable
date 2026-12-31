import type { Finish } from "../../../lib/plan/flooring/flooring.ts";
import type { Units } from "../../../lib/plan/units.ts";
import type { AreaDraft } from "../../stage/areas/areas.ts";
import { describeShift } from "../draw/describe-effects.ts";
import type { HomeEdit } from "../home-history.ts";

export type NewArea = { id: string; finish: Finish };

export function editForArea(floor: number, draft: AreaDraft, { id, finish }: NewArea): HomeEdit {
  if (draft.kind === "new") {
    return { name: "add-flooring-area", input: { floor, id, corners: draft.corners, ...finish } };
  }
  const { area } = draft;
  return draft.kind === "move"
    ? { name: "change-flooring-area", input: { floor, area, by: draft.by } }
    : { name: "change-flooring-area", input: { floor, area, corners: draft.corners } };
}

export function wordsForArea(draft: AreaDraft, units: Units): string {
  if (draft.kind === "new") {
    return "Added the area. The arrow keys move it";
  }
  return draft.kind === "move" ? `Moved the area ${describeShift(draft.by, units)}` : "Reshaped the area";
}
