import type { ArrangedPiece } from "../../../lib/arrangement.ts";
import { floorToArrange } from "../../../lib/house/floor-to-arrange.ts";
import { arrange, pieceOn } from "../../../lib/plan/furniture/arrange.ts";
import type { FloorToArrange, FurnitureEdit } from "../../../lib/plan/furniture/arrange.ts";
import { describeEdit, describeRefusal } from "../../../lib/plan/furniture/describe-arranging.ts";
import type { Arranging } from "../../stage/plan/arranging.ts";
import { withFurniture } from "../home.ts";
import type { Homes } from "../use-homes.ts";

export function arrangeOn(
  { home, edit, isPreview = false }: Homes,
  say: (text: string) => void,
): Arranging["onArrange"] | null {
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
    const floor = floorToArrange(house, level);
    const { refusal } = arrange(floor, change);
    if (refusal) {
      say(describeRefusal(refusal, pieceIn(change, floor)));
      return false;
    }
    edit({
      words: describeEdit(change, floor),
      storey,
      apply: (now) => withFurniture(now, storey, change),
    });
    if (change.kind === "put-back") {
      say("All furniture is back in the automatic layout");
    }
    return true;
  };
}

function pieceIn(change: FurnitureEdit, floor: FloorToArrange): ArrangedPiece | null {
  if (change.kind === "put-back") {
    return null;
  }
  return change.kind === "add" || change.kind === "swap" ? change.piece : pieceOn(floor, change.id);
}
