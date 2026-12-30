import type { ReactNode } from "react";

import {
  CABINETS,
  FIRST_CABINET,
  KITCHEN_CABINET_TYPES,
  refit,
  sizeFor,
} from "../../../lib/plan/furniture/cabinets.ts";
import { pictureOfCabinet } from "../../../lib/plan/furniture/picture-of.ts";
import { CabinetForm } from "./CabinetForm.tsx";
import type { CabinetPiecesProps } from "./CabinetForm.tsx";

export function CabinetPieces({ units, coming, adding }: CabinetPiecesProps): ReactNode {
  const { browsing } = adding;
  const chosen = browsing.now.cabinet ?? FIRST_CABINET;
  const kinds = KITCHEN_CABINET_TYPES.map((type) => ({
    name: CABINETS[type].name,
    picture: pictureOfCabinet(type),
    isChosen: type === chosen.type,
    cabinet: refit(chosen, type, sizeFor(type, chosen.size)),
  }));
  return (
    <CabinetForm
      units={units}
      coming={coming}
      adding={adding}
      label="Kinds of cabinets"
      kinds={kinds}
      chosen={chosen}
      onChoose={(cabinet) => browsing.change({ cabinet })}
    />
  );
}
