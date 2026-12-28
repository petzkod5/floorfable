import type { ReactNode } from "react";

import { CABINETS, inches } from "../../lib/plan/furniture/cabinets.ts";
import type { Cabinet } from "../../lib/plan/furniture/cabinets.ts";
import type { Size } from "../../lib/plan/furniture/catalog.ts";
import { formatWidth } from "../../lib/plan/units.ts";
import type { Units } from "../../lib/plan/units.ts";

type CabinetSizesProps = { cabinet: Cabinet; units: Units; onChange: (size: Size) => void };

const SIDES = [
  { side: "width", label: "Width" },
  { side: "height", label: "Height" },
  { side: "depth", label: "Depth" },
] as const;

const SAME_SIZE = 0.001;

export function CabinetSizes({ cabinet: { type, size }, units, onChange }: CabinetSizesProps): ReactNode {
  return (
    <div className="cabinet-sizes">
      {SIDES.map(({ side, label }) => {
        const { current, choices } = choicesFor(CABINETS[type].inches[side], size[side]);
        return choices.length === 1 ? (
          <p key={side}>
            {label} <span>{formatWidth(current, units)}</span>
          </p>
        ) : (
          <label key={side}>
            {label}
            <select value={current} onChange={({ target }) => onChange({ ...size, [side]: Number(target.value) })}>
              {choices.map((meters) => (
                <option key={meters} value={meters}>
                  {formatWidth(meters, units)}
                </option>
              ))}
            </select>
          </label>
        );
      })}
    </div>
  );
}

function choicesFor(onSale: readonly number[], meters: number): { current: number; choices: number[] } {
  const sold = onSale.map((amount) => inches(amount));
  const same = sold.find((one) => Math.abs(one - meters) < SAME_SIZE);
  return same === undefined
    ? { current: meters, choices: [...sold, meters].toSorted((one, other) => one - other) }
    : { current: same, choices: sold };
}
