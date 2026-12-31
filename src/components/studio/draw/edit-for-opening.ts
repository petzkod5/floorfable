import type { OpeningDraft } from "../../../lib/draw/opening-draft.ts";
import { lengthOf } from "../../../lib/draw/spans.ts";
import { middleOf } from "../../../lib/plan/geometry.ts";
import type { HomeEdit } from "../home-history.ts";

const SAME_WIDTH = 0.001;

export function editForOpening(floor: number, draft: OpeningDraft): HomeEdit {
  if (draft.kind === "opening") {
    return { name: "add-openings", input: { floor, openings: [{ kind: draft.opening, at: draft.at }] } };
  }
  const { from, width } = draft;
  const at = middleOf(from);
  if (draft.kind === "opening-end") {
    return { name: "change-opening", input: { floor, at, width, end: draft.end } };
  }
  const isResized = Math.abs(width - lengthOf(from)) > SAME_WIDTH;
  return { name: "change-opening", input: { floor, at, to: draft.to, ...(isResized && { width }) } };
}
