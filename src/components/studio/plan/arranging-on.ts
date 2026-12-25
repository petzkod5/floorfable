import { floorToArrange } from "../../../lib/house/floor-to-arrange.ts";
import { arrange, pieceOn } from "../../../lib/plan/furniture/arrange.ts";
import type { FurnitureEdit } from "../../../lib/plan/furniture/arrange.ts";
import { describeEdit, describeRefusal } from "../../../lib/plan/furniture/describe-arranging.ts";
import type { Arranging } from "../../stage/plan/arranging.ts";
import { withFurniture } from "../home.ts";
import type { Homes } from "../use-homes.ts";

export function arrangingOn({ home, edit }: Homes, say: (text: string) => void): Arranging | null {
  const { house, shown } = home;
  const level = shown === null ? undefined : house.levels[shown];
  if (!level) {
    return null;
  }
  const { storey } = level;
  return {
    onArrange: (change: FurnitureEdit) => {
      const floor = floorToArrange(house, level);
      const { refusal } = arrange(floor, change);
      if (refusal) {
        say(describeRefusal(refusal, change.kind === "put-back" ? null : pieceOn(floor, change.id)));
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
    },
  };
}
