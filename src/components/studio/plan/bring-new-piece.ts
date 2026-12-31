import type { ArrangedPiece } from "../../../lib/arrangement.ts";
import { floorToArrange } from "../../../lib/house/floor-to-arrange.ts";
import { refusalToAdd } from "../../../lib/plan/furniture/arrange.ts";
import { describeRefusal } from "../../../lib/plan/furniture/describe-arranging.ts";
import { groundFloor, levelOnShow } from "../home.ts";
import { addNearby } from "./add-nearby.ts";
import type { ArrangeOptions } from "./arrange-on.ts";
import type { NewPieces } from "./use-new-pieces.ts";

type BringingOptions = ArrangeOptions & Pick<NewPieces, "carry" | "remember"> & { onFurnish: () => void };
type Bringing = {
  pickUp: (piece: ArrangedPiece) => boolean;
  addNear: (piece: ArrangedPiece, angle: number | null) => void;
  holdOnPlan: (piece: ArrangedPiece) => void;
};

export function bringNewPiece({ homes, units, say, carry, remember, onFurnish }: BringingOptions): Bringing {
  const { home, mode, latest, changeMode } = homes;

  function hasRoomFor(piece: ArrangedPiece): boolean {
    const now = latest();
    const level = levelOnShow(now);
    const refusal = level && refusalToAdd(floorToArrange(now.house, level));
    onFurnish();
    carry(null, null);
    if (refusal) {
      say(describeRefusal(refusal, piece, units));
    }
    return level !== null && refusal === null;
  }

  function pickUp(piece: ArrangedPiece): boolean {
    const { shown } = latest();
    const isPossible = hasRoomFor(piece) && shown !== null;
    if (isPossible) {
      carry(piece, { floor: shown, mode });
    }
    return isPossible;
  }

  return {
    pickUp,
    addNear: (piece, angle) => {
      if (hasRoomFor(piece) && addNearby({ homes: { ...homes, home: latest() }, units, say }, { piece, angle })) {
        remember(piece.id);
      }
    },
    holdOnPlan: (piece) => {
      if (mode === "plan") {
        pickUp(piece);
        return;
      }
      onFurnish();
      changeMode("plan");
      carry(piece, { floor: home.shown ?? groundFloor(home), mode: "plan" });
    },
  };
}
