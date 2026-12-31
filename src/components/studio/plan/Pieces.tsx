import type { ReactNode } from "react";

import type { ArrangedPiece } from "../../../lib/arrangement.ts";
import type { Units } from "../../../lib/plan/units.ts";
import type { PoseStore } from "../../stage/pose-store.ts";
import { StoreFurniture } from "../../stores/StoreFurniture.tsx";
import type { Home } from "../home.ts";
import { AppliancePieces } from "./AppliancePieces.tsx";
import { BathroomPieces } from "./BathroomPieces.tsx";
import { CabinetPieces } from "./CabinetPieces.tsx";
import { SimplePieces } from "./SimplePieces.tsx";
import type { Adding } from "./use-adding.ts";

export type PiecesProps = {
  home: Home;
  poses: PoseStore;
  units: Units;
  coming: ArrangedPiece | null;
  adding: Adding;
};

export function Pieces({ home, poses, units, coming, adding }: PiecesProps): ReactNode {
  const { swapping, browsing, onPick, onPoint } = adding;
  const { source } = browsing.now;
  if (source === "cabinets") {
    return <CabinetPieces key={swapping?.id} units={units} coming={coming} adding={adding} />;
  }
  if (source === "appliances") {
    return <AppliancePieces key={swapping?.id} units={units} coming={coming} adding={adding} />;
  }
  if (source === "bathroom") {
    return <BathroomPieces key={swapping?.id} units={units} coming={coming} adding={adding} />;
  }
  return source === "stores" ? (
    <StoreFurniture
      key={swapping?.id}
      units={units}
      swapping={swapping}
      browsing={browsing}
      onPoint={onPoint}
      onPick={onPick}
    />
  ) : (
    <SimplePieces
      key={swapping?.id}
      home={home}
      poses={poses}
      units={units}
      browsing={browsing}
      coming={coming}
      onPoint={onPoint}
      onPick={onPick}
    />
  );
}
