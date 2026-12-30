import { newShowerPiece } from "../../../lib/plan/furniture/new-piece.ts";
import { pictureOfShower } from "../../../lib/plan/furniture/picture-of.ts";
import { asShower, asTub, FIRST_SHOWER } from "../../../lib/plan/furniture/showers.ts";
import type { Shower } from "../../../lib/plan/furniture/showers.ts";
import { isTubEntrance } from "../../../lib/plan/furniture/tubs.ts";
import type { Tile } from "./KindForm.tsx";
import { isFitted } from "./making-cabinet.ts";
import type { FittedPiecesProps } from "./making-cabinet.ts";

type ShowerMaking = { shower: Shower; change: (next: Shower) => void; tiles: Tile[] };

export function makingShower({ coming, adding }: Pick<FittedPiecesProps, "coming" | "adding">): ShowerMaking {
  const { swapping, browsing, onPick } = adding;
  const shower = browsing.now.shower ?? FIRST_SHOWER;

  function choose(next: Shower, isTaken: boolean): void {
    browsing.change({ bathroomKind: "shower", shower: next });
    if (isTaken) {
      onPick(newShowerPiece(next), true);
    }
  }

  const change = (next: Shower): void => choose(next, isFitted(coming));
  const isTub = isTubEntrance(shower.entrance);
  const tileFor = (name: string, next: Shower): Tile => {
    const isForTub = isTubEntrance(next.entrance);
    return {
      name,
      picture: pictureOfShower(isForTub),
      isChosen: browsing.now.bathroomKind === "shower" && isForTub === isTub,
      onChoose: () => change(next),
      onDrag: () => choose(next, swapping === null),
    };
  };
  return {
    shower,
    change,
    tiles: [tileFor("Glass shower", asShower(shower)), tileFor("Bathtub with shower", asTub(shower))],
  };
}
