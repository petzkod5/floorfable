import { toDegrees, toItem } from "../../../lib/actions/inputs.ts";
import type { FurnitureEdit } from "../../../lib/plan/furniture/arrange.ts";
import type { LookEdit } from "../../../lib/plan/furniture/change-look.ts";
import type { Units } from "../../../lib/plan/units.ts";
import type { Arranging } from "../../stage/plan/arranging.ts";
import type { HomeEdit } from "../home-history.ts";
import type { Homes } from "../use-homes.ts";

export type ArrangeOptions = { homes: Homes; units: Units; say: (text: string) => void };

export function arrangeOn({ homes, units, say }: ArrangeOptions): Arranging["onArrange"] | null {
  const { home, edit, isPreview = false } = homes;
  const { house, shown } = home;
  const level = shown === null ? undefined : house.levels[shown];
  if (!level) {
    return null;
  }
  const { storey } = level;
  return (change) => {
    if (isPreview) {
      say("Keep or discard the design before you change the furniture");
      return false;
    }
    const refusal = edit({ ...editFor(storey, change), units });
    if (refusal) {
      say(refusal.message);
      return false;
    }
    if (change.kind === "put-back") {
      say("All furniture is back in the automatic layout");
    }
    return true;
  };
}

export function editFor(floor: number, change: FurnitureEdit): HomeEdit {
  if (change.kind === "put-back") {
    return { name: "put-back-furniture", input: { floor } };
  }
  if (change.kind === "add") {
    const { piece, at, angle } = change;
    return {
      name: "add-furniture",
      input: { floor, id: piece.id, item: toItem(piece), at, angle: toDegrees(angle) },
    };
  }
  if (change.kind === "restyle") {
    return { name: "restyle-cabinets", input: { floor, ids: change.ids, ...change.look } };
  }
  if (change.kind === "refinish") {
    return { name: "restyle-appliances", input: { floor, ids: change.ids, ...change.look } };
  }
  if (change.kind === "restyle-shower") {
    return { name: "restyle-showers", input: { floor, ids: change.ids, ...change.look } };
  }
  return editOf({ floor, id: change.id }, change);
}

function editOf(
  which: { floor: number; id: string },
  change: Exclude<FurnitureEdit, { kind: "add" | "put-back" } | LookEdit>,
): HomeEdit {
  if (change.kind === "remove") {
    return { name: "remove-furniture", input: which };
  }
  if (change.kind === "swap") {
    return { name: "swap-furniture", input: { ...which, item: toItem(change.piece) } };
  }
  const angle = toDegrees(change.angle);
  return change.kind === "turn"
    ? { name: "turn-furniture", input: { ...which, angle } }
    : { name: "move-furniture", input: { ...which, at: change.at, angle } };
}
