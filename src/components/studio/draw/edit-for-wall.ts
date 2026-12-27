import { lineOfDraft } from "../../../lib/draw/wall-draft.ts";
import type { WallDraft } from "../../../lib/draw/wall-draft.ts";
import { middleOf } from "../../../lib/plan/geometry.ts";
import type { Spot } from "../../../lib/plan/geometry.ts";
import type { HomeEdit } from "../home-history.ts";

export function editForWall(floor: number, draft: WallDraft): HomeEdit {
  const at = middleOf(draft.line);
  if (draft.kind === "wall-move") {
    return { name: "move-wall", input: { floor, at, by: draft.by } };
  }
  return draft.kind === "wall-end"
    ? { name: "move-wall-end", input: { floor, at, end: draft.line.end, to: draft.to } }
    : { name: "add-wall", input: { floor, from: draft.line.start, to: draft.line.end } };
}

export function spotAfter(draft: WallDraft): Spot {
  return middleOf(lineOfDraft(draft));
}
