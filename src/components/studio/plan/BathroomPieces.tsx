import { useRef } from "react";
import type { ReactNode } from "react";

import type { ArrangedPiece } from "../../../lib/arrangement.ts";
import { newShowerPiece } from "../../../lib/plan/furniture/new-piece.ts";
import { pictureOfShower } from "../../../lib/plan/furniture/picture-of.ts";
import {
  FIRST_SHOWER,
  restyledShower,
  SHOWER_LENGTHS,
  withEntranceThatFits,
} from "../../../lib/plan/furniture/showers.ts";
import type { Shower } from "../../../lib/plan/furniture/showers.ts";
import type { Units } from "../../../lib/plan/units.ts";
import { SizeChoices } from "../../cabinets/SizeChoices.tsx";
import { isPointed } from "../../keys.ts";
import { ShowerLooks } from "../../showers/ShowerLooks.tsx";
import { useBorrowedFocus } from "../../use-borrowed-focus.ts";
import { KindTile } from "./KindTile.tsx";
import type { Adding } from "./use-adding.ts";

type BathroomPiecesProps = { units: Units; coming: ArrangedPiece | null; adding: Adding };

export function BathroomPieces({ units, coming, adding }: BathroomPiecesProps): ReactNode {
  const { swapping, browsing, onPick } = adding;
  const box = useRef<HTMLDivElement>(null);
  useBorrowedFocus(box, swapping !== null);
  const shower = browsing.now.shower ?? FIRST_SHOWER;

  function change(next: Shower): void {
    browsing.change({ shower: next });
    if (coming?.kind === "fitted-shower") {
      onPick(newShowerPiece(next), true);
    }
  }

  function dragOut(): void {
    if (!swapping) {
      onPick(newShowerPiece(shower), true);
    }
  }

  return (
    <div ref={box} className="cabinets" tabIndex={-1}>
      <ul className="piece-tiles" aria-label="Kinds of bathroom furniture">
        <li>
          <KindTile
            name="Glass shower"
            picture={pictureOfShower()}
            isChosen
            onChoose={() => change(shower)}
            onDrag={dragOut}
          />
        </li>
      </ul>
      <SizeChoices
        size={shower.size}
        sold={SHOWER_LENGTHS}
        units={units}
        onChange={(changed) => change(withEntranceThatFits({ ...shower, size: { ...shower.size, ...changed } }))}
      />
      <ShowerLooks shower={shower} onChange={(look) => change(restyledShower(shower, look))} />
      <button
        type="button"
        className="primary"
        onClick={({ nativeEvent }) => onPick(newShowerPiece(shower), isPointed(nativeEvent))}
      >
        {swapping ? "Swap it in" : "Place it"}
      </button>
    </div>
  );
}
