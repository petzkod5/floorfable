import type { ReactNode } from "react";

import { FIRST_VANITY_CABINET, inches } from "../../../lib/plan/furniture/cabinets.ts";
import { pictureOfVanity } from "../../../lib/plan/furniture/picture-of.ts";
import { isDoubleVanity } from "../../../lib/plan/furniture/vanities.ts";
import { CabinetForm } from "./CabinetForm.tsx";
import type { CabinetPiecesProps } from "./CabinetForm.tsx";

const VANITIES = [
  { name: "Single vanity", isDouble: false, width: FIRST_VANITY_CABINET.size.width },
  { name: "Double vanity", isDouble: true, width: inches(60) },
];

export function BathroomPieces({ units, coming, adding }: CabinetPiecesProps): ReactNode {
  const { browsing } = adding;
  const chosen = browsing.now.bathroomCabinet ?? FIRST_VANITY_CABINET;
  const kinds = VANITIES.map(({ name, isDouble, width }) => {
    const isChosen = isDouble === isDoubleVanity(chosen);
    return {
      name,
      picture: pictureOfVanity(isDouble),
      isChosen,
      cabinet: isChosen ? chosen : { ...chosen, size: { ...chosen.size, width } },
    };
  });
  return (
    <CabinetForm
      units={units}
      coming={coming}
      adding={adding}
      label="Kinds of vanities"
      kinds={kinds}
      chosen={chosen}
      onChoose={(bathroomCabinet) => browsing.change({ bathroomCabinet })}
    />
  );
}
