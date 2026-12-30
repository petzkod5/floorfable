import type { ReactNode } from "react";

import type { Hinge } from "../../lib/plan/furniture/cabinets.ts";
import {
  ENTRANCE_NAMES,
  entrancesFor,
  FRAME_LOOKS,
  SHOWER_FRAMES,
  TILE_COLORS,
} from "../../lib/plan/furniture/showers.ts";
import type { Shower, ShowerLook } from "../../lib/plan/furniture/showers.ts";
import { LookRow } from "../cabinets/LookRow.tsx";
import { Switch } from "../Switch.tsx";
import { ShowerBenchRows } from "./ShowerBenchRows.tsx";

type ShowerLooksProps = { shower: Shower; onChange: (look: ShowerLook) => void };

const SIDES: { value: Hinge; label: string }[] = [
  { value: "left", label: "Left" },
  { value: "right", label: "Right" },
];
const FRAMES = SHOWER_FRAMES.map((frame) => ({ value: frame, label: FRAME_LOOKS[frame].name }));

export function ShowerLooks({ shower, onChange }: ShowerLooksProps): ReactNode {
  const { size, entrance, fixedSide, frame, tile } = shower;
  const entrances = entrancesFor(size.width).map((value) => ({ value, label: ENTRANCE_NAMES[value] }));
  const isHinged = entrance === "hinged";
  return (
    <div className="cabinet-looks">
      <LookRow label="Entrance">
        {entrances.length === 1 ? (
          <span>{ENTRANCE_NAMES[entrance]}</span>
        ) : (
          <Switch
            label="Entrance"
            options={entrances}
            value={entrance}
            onChange={(next) => onChange({ entrance: next })}
          />
        )}
      </LookRow>
      <LookRow label={isHinged ? "Hinges" : "Fixed glass"}>
        <Switch
          label={isHinged ? "Side of the hinges" : "Side of the fixed glass"}
          options={SIDES}
          value={fixedSide}
          onChange={(next) => onChange({ fixedSide: next })}
        />
      </LookRow>
      <ShowerBenchRows shower={shower} sides={SIDES} onChange={onChange} />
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
