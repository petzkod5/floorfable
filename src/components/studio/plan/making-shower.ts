import { newShowerPiece } from "../../../lib/plan/furniture/new-piece.ts";
import { pictureOfShower } from "../../../lib/plan/furniture/picture-of.ts";
import { FIRST_SHOWER } from "../../../lib/plan/furniture/showers.ts";
import type { Shower } from "../../../lib/plan/furniture/showers.ts";
import type { Tile } from "./KindForm.tsx";
import { isFitted } from "./making-cabinet.ts";
import type { FittedPiecesProps } from "./making-cabinet.ts";

type ShowerMaking = { shower: Shower; change: (next: Shower) => void; tile: Tile };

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
  return {
    shower,
    change,
    tile: {
      name: "Glass shower",
      picture: pictureOfShower(),
      isChosen: browsing.now.bathroomKind === "shower",
      onChoose: () => change(shower),
      onDrag: () => choose(shower, swapping === null),
    },
  };
}
