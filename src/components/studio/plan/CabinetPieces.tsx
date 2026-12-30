import type { ReactNode } from "react";

import {
  CABINETS,
  FIRST_CABINET,
  KITCHEN_CABINET_TYPES,
  refit,
  sizeFor,
} from "../../../lib/plan/furniture/cabinets.ts";
import { newCabinetPiece } from "../../../lib/plan/furniture/new-piece.ts";
import { pictureOfCabinet } from "../../../lib/plan/furniture/picture-of.ts";
import { CabinetChoices } from "./CabinetChoices.tsx";
import { KindForm } from "./KindForm.tsx";
import { makingCabinet } from "./making-cabinet.ts";
import type { FittedPiecesProps } from "./making-cabinet.ts";

export function CabinetPieces({ units, coming, adding }: FittedPiecesProps): ReactNode {
  const { swapping, browsing, onPick } = adding;
  const chosen = browsing.now.cabinet ?? FIRST_CABINET;
  const { cabinet, change, tileOf } = makingCabinet(
    { coming, adding },
    { chosen, onChoose: (next) => browsing.change({ cabinet: next }) },
  );
  const tiles = KITCHEN_CABINET_TYPES.map((type) =>
    tileOf({
      name: CABINETS[type].name,
      picture: pictureOfCabinet(type),
      isChosen: type === chosen.type,
      cabinet: refit(chosen, type, sizeFor(type, chosen.size)),
    }),
  );
  return (
    <KindForm
      label="Kinds of cabinets"
      tiles={tiles}
      isSwapping={swapping !== null}
      onPlace={(byPointer) => onPick(newCabinetPiece(cabinet), byPointer)}
    >
      <CabinetChoices cabinet={cabinet} units={units} onChange={change} />
    </KindForm>
  );
}
