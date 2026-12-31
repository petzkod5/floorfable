import type { ReactNode } from "react";

import type { Size } from "../../lib/plan/furniture/catalog.ts";
import { formatWidth } from "../../lib/plan/units.ts";
import type { Units } from "../../lib/plan/units.ts";

type SizeChoicesProps = {
  size: Size;
  sold: Record<keyof Size, number[]>;
  units: Units;
  onChange: (changed: Partial<Size>) => void;
  children?: ReactNode;
};
type LengthProps = { label: string; meters: number; sold: number[]; units: Units; onChange: (meters: number) => void };

const SIDES = [
  { side: "width", label: "Width" },
  { side: "height", label: "Height" },
  { side: "depth", label: "Depth" },
] as const;
const SAME_SIZE = 0.001;

export function SizeChoices({ size, sold, units, onChange, children }: SizeChoicesProps): ReactNode {
  return (
    <div className="cabinet-sizes">
      {SIDES.map(({ side, label }) => (
        <LengthChoice
          key={side}
          label={label}
          meters={size[side]}
          sold={sold[side]}
          units={units}
          onChange={(meters) => onChange({ [side]: meters })}
        />
      ))}
      {children}
    </div>
  );
}

export function LengthChoice({ label, meters, sold, units, onChange }: LengthProps): ReactNode {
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
