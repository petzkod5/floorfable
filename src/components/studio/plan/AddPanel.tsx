import type { ReactNode } from "react";

import type { ArrangedPiece } from "../../../lib/arrangement.ts";
import { nameOf } from "../../../lib/plan/furniture/describe-arranging.ts";
import type { Units } from "../../../lib/plan/units.ts";
import type { PoseStore } from "../../stage/pose-store.ts";
import { StoreFurniture } from "../../stores/StoreFurniture.tsx";
import { Switch } from "../../Switch.tsx";
import type { Home } from "../home.ts";
import { CabinetPieces } from "./CabinetPieces.tsx";
import { SimplePieces } from "./SimplePieces.tsx";
import type { Adding } from "./use-adding.ts";
import type { Source } from "./use-browsing.ts";

type AddPanelProps = {
  home: Home;
  poses: PoseStore;
  units: Units;
  coming: ArrangedPiece | null;
  adding: Adding;
};

const SOURCES: { value: Source; label: string }[] = [
  { value: "simple", label: "Simple" },
  { value: "cabinets", label: "Cabinets" },
  { value: "stores", label: "From stores" },
];

export function AddPanel({ home, poses, units, coming, adding }: AddPanelProps): ReactNode {
  const { swapping, browsing, onKeep } = adding;
  const { source } = browsing.now;

  return (
    <>
      {swapping ? (
        <div className="add-source">
          <h2>Swapping the {nameOf(swapping, units)}</h2>
          <button type="button" className="quiet" onClick={onKeep}>
            Keep it
          </button>
        </div>
      ) : (
        <div className="add-source">
          <h2>Add furniture</h2>
          <Switch
            label="Where the furniture comes from"
            options={SOURCES}
            value={source}
            onChange={(next) => browsing.change({ source: next })}
          />
        </div>
      )}
      <Pieces
        key={swapping?.id}
        source={swapping ? sourceFor(swapping) : source}
        home={home}
        poses={poses}
        units={units}
        coming={coming}
        adding={adding}
      />
    </>
  );
}

function sourceFor({ kind }: ArrangedPiece): Source {
  return kind === "cabinet" ? "cabinets" : "stores";
}

function Pieces({ source, home, poses, units, coming, adding }: AddPanelProps & { source: Source }): ReactNode {
  const { swapping, browsing, onPick } = adding;
  if (source === "cabinets") {
    return <CabinetPieces units={units} coming={coming} adding={adding} />;
  }
  return source === "stores" ? (
    <StoreFurniture units={units} swapping={swapping} browsing={browsing} onPick={onPick} />
  ) : (
    <SimplePieces home={home} poses={poses} units={units} browsing={browsing} coming={coming} onPick={onPick} />
  );
}
