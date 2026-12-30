import type { ReactNode } from "react";

import { FIRST_VANITY_CABINET, inches } from "../../../lib/plan/furniture/cabinets.ts";
import { newCabinetPiece, newShowerPiece } from "../../../lib/plan/furniture/new-piece.ts";
import { pictureOfVanity } from "../../../lib/plan/furniture/picture-of.ts";
import { isDoubleVanity } from "../../../lib/plan/furniture/vanities.ts";
import { CabinetChoices } from "./CabinetChoices.tsx";
import { KindForm } from "./KindForm.tsx";
import { makingCabinet } from "./making-cabinet.ts";
import type { FittedPiecesProps } from "./making-cabinet.ts";
import { makingShower } from "./making-shower.ts";
import { ShowerChoices } from "./ShowerChoices.tsx";

const VANITIES = [
  { name: "Single vanity", isDouble: false, width: FIRST_VANITY_CABINET.size.width },
  { name: "Double vanity", isDouble: true, width: inches(60) },
];

export function BathroomPieces({ units, coming, adding }: FittedPiecesProps): ReactNode {
  const { swapping, browsing, onPick } = adding;
  const isShower = browsing.now.bathroomKind === "shower";
  const chosen = browsing.now.bathroomCabinet ?? FIRST_VANITY_CABINET;
  const {
    cabinet,
    change: changeVanity,
    tileOf,
  } = makingCabinet(
    { coming, adding },
    { chosen, onChoose: (bathroomCabinet) => browsing.change({ bathroomKind: "vanity", bathroomCabinet }) },
  );
  const { shower, change: changeShower, tiles: showerTiles } = makingShower({ coming, adding });
  const vanityTiles = VANITIES.map(({ name, isDouble, width }) => {
    const isLast = isDouble === isDoubleVanity(chosen);
    return tileOf({
      name,
      picture: pictureOfVanity(isDouble),
      isChosen: isLast && !isShower,
      cabinet: isLast ? chosen : { ...chosen, size: { ...chosen.size, width } },
    });
  });
  return (
    <KindForm
      label="Kinds of bathroom furniture"
      tiles={[...vanityTiles, ...showerTiles]}
      isSwapping={swapping !== null}
      onPlace={(byPointer) => onPick(isShower ? newShowerPiece(shower) : newCabinetPiece(cabinet), byPointer)}
    >
      {isShower ? (
        <ShowerChoices shower={shower} units={units} onChange={changeShower} />
      ) : (
        <CabinetChoices cabinet={cabinet} units={units} onChange={changeVanity} />
      )}
    </KindForm>
  );
}
