import type { ReactNode } from "react";

import { bottomsFor, CABINETS, hangs, inches, refit } from "../../lib/plan/furniture/cabinets.ts";
import type { Cabinet } from "../../lib/plan/furniture/cabinets.ts";
import type { Size } from "../../lib/plan/furniture/catalog.ts";
import { formatWidth } from "../../lib/plan/units.ts";
import type { Units } from "../../lib/plan/units.ts";

type CabinetSizesProps = { cabinet: Cabinet; units: Units; onChange: (cabinet: Cabinet) => void };
type LengthProps = { label: string; meters: number; sold: number[]; units: Units; onChange: (meters: number) => void };

const SIDES = [
  { side: "width", label: "Width" },
  { side: "height", label: "Height" },
  { side: "depth", label: "Depth" },
] as const;

const SAME_SIZE = 0.001;

export function CabinetSizes({ cabinet, units, onChange }: CabinetSizesProps): ReactNode {
  const { type, size, bottom } = cabinet;
  const changeSize = (changed: Partial<Size>): void => onChange(refit(cabinet, type, { ...size, ...changed }));
  return (
    <div className="cabinet-sizes">
      {SIDES.map(({ side, label }) => (
        <Length
          key={side}
          label={label}
          meters={size[side]}
          sold={CABINETS[type].inches[side].map((amount) => inches(amount))}
          units={units}
          onChange={(meters) => changeSize({ [side]: meters })}
        />
      ))}
      {hangs(type) && (
        <Length
          label="Above the floor"
          meters={bottom}
          sold={bottomsFor(size)}
          units={units}
          onChange={(meters) => onChange({ ...cabinet, bottom: meters })}
        />
      )}
    </div>
  );
}

function Length({ label, meters, sold, units, onChange }: LengthProps): ReactNode {
  const { current, choices } = choicesFor(sold, meters);
  return choices.length === 1 ? (
    <p>
      {label} <span>{formatWidth(current, units)}</span>
    </p>
  ) : (
    <label>
      {label}
      <select value={current} onChange={({ target }) => onChange(Number(target.value))}>
        {choices.map((choice) => (
          <option key={choice} value={choice}>
            {formatWidth(choice, units)}
          </option>
        ))}
      </select>
    </label>
  );
}

function choicesFor(sold: number[], meters: number): { current: number; choices: number[] } {
  const same = sold.find((one) => Math.abs(one - meters) < SAME_SIZE);
  return same === undefined
    ? { current: meters, choices: [...sold, meters].toSorted((one, other) => one - other) }
    : { current: same, choices: sold };
}
