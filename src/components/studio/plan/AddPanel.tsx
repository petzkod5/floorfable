import { useState } from "react";
import type { ReactNode } from "react";

import type { ArrangedPiece } from "../../../lib/arrangement.ts";
import { nameOf } from "../../../lib/plan/furniture/describe-arranging.ts";
import type { Units } from "../../../lib/plan/units.ts";
import type { PoseStore } from "../../stage/pose-store.ts";
import { StoreFurniture } from "../../stores/StoreFurniture.tsx";
import { Switch } from "../../Switch.tsx";
import type { Home } from "../home.ts";
import { SimplePieces } from "./SimplePieces.tsx";
import type { Adding } from "./use-arranging.ts";

type AddPanelProps = {
  home: Home;
  poses: PoseStore;
  units: Units;
  coming: ArrangedPiece | null;
  adding: Adding;
};
type Source = "simple" | "stores";

const SOURCES: { value: Source; label: string }[] = [
  { value: "simple", label: "Simple" },
  { value: "stores", label: "From stores" },
];

export function AddPanel({ home, poses, units, coming, adding }: AddPanelProps): ReactNode {
  const { swapping, onPickUp, onAddNearby, onSwapIn, onKeep } = adding;
  const [source, setSource] = useState<Source>("simple");

  function pick(piece: ArrangedPiece, byPointer: boolean): void {
    if (swapping) {
      onSwapIn(piece);
    } else if (byPointer) {
      onPickUp(piece);
    } else {
      onAddNearby(piece, null);
    }
  }

  return (
    <>
      <h2 className="sr-only">Add furniture</h2>
      {swapping ? (
        <div className="add-source">
          <p>Swapping the {nameOf(swapping)}</p>
          <button type="button" className="store-action" onClick={onKeep}>
            Keep it
          </button>
        </div>
      ) : (
        <div className="add-source">
          <Switch label="Where the furniture comes from" options={SOURCES} value={source} onChange={setSource} />
        </div>
      )}
      {swapping || source === "stores" ? (
        <StoreFurniture key={swapping?.id} units={units} swapping={swapping} onPick={pick} />
      ) : (
        <SimplePieces home={home} poses={poses} units={units} coming={coming} onPick={pick} />
      )}
    </>
  );
}
