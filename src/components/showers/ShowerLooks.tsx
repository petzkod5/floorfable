import type { ReactNode } from "react";

import type { Hinge } from "../../lib/plan/furniture/cabinets.ts";
import {
  ENTRANCE_NAMES,
  entrancesOf,
  FRAME_LOOKS,
  SHOWER_FRAMES,
  TILE_COLORS,
} from "../../lib/plan/furniture/showers.ts";
import type { Entrance, Shower, ShowerLook } from "../../lib/plan/furniture/showers.ts";
import { isTubEntrance } from "../../lib/plan/furniture/tubs.ts";
import { LookRow } from "../cabinets/LookRow.tsx";
import { Switch } from "../Switch.tsx";
import { ShowerBenchRows } from "./ShowerBenchRows.tsx";

type ShowerLooksProps = { shower: Shower; onChange: (look: ShowerLook) => void };

const SIDES: { value: Hinge; label: string }[] = [
  { value: "left", label: "Left" },
  { value: "right", label: "Right" },
];
const FRAMES = SHOWER_FRAMES.map((frame) => ({ value: frame, label: FRAME_LOOKS[frame].name }));

function sideOf(entrance: Entrance): string {
  if (isTubEntrance(entrance)) {
    return "Shower head";
  }
  return entrance === "hinged" ? "Hinges" : "Fixed glass";
}

export function ShowerLooks({ shower, onChange }: ShowerLooksProps): ReactNode {
  const { entrance, fixedSide, frame, tile } = shower;
  const entrances = entrancesOf(shower).map((value) => ({ value, label: ENTRANCE_NAMES[value] }));
  const entranceLabel = isTubEntrance(entrance) ? "Glass" : "Entrance";
  const side = sideOf(entrance);
  return (
    <div className="cabinet-looks">
      <LookRow label={entranceLabel}>
        {entrances.length === 1 ? (
          <span>{ENTRANCE_NAMES[entrance]}</span>
        ) : (
          <Switch
            label={entranceLabel}
            options={entrances}
            value={entrance}
            onChange={(next) => onChange({ entrance: next })}
          />
        )}
      </LookRow>
      <LookRow label={side}>
        <Switch
          label={`Side of the ${side.toLowerCase()}`}
          options={SIDES}
          value={fixedSide}
          onChange={(next) => onChange({ fixedSide: next })}
        />
      </LookRow>
      {!isTubEntrance(entrance) && <ShowerBenchRows shower={shower} sides={SIDES} onChange={onChange} />}
      <LookRow label="Frame">
        <Switch label="Frame" options={FRAMES} value={frame} onChange={(next) => onChange({ frame: next })} />
      </LookRow>
      <LookRow label="Tiles" />
      <div className="paint-colors cabinet-colors" role="group" aria-label="Color of the tiles">
        {TILE_COLORS.map(({ name, color }) => (
          <button
            key={color}
            type="button"
            className="paint-color"
            style={{ backgroundColor: color }}
            title={name}
            aria-label={name}
            aria-pressed={tile.toLowerCase() === color}
            onClick={() => onChange({ tile: color })}
          />
        ))}
      </div>
    </div>
  );
}
