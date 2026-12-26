import type { ReactNode } from "react";

import type { SunSettings } from "../../lib/sun.ts";
import { DateField } from "./DateField.tsx";
import { PlaceField } from "./PlaceField.tsx";

type SunSetupProps = { id: string; sun: SunSettings; onChange: (changes: Partial<SunSettings>) => void };

const BEARINGS = ["north", "northeast", "east", "southeast", "south", "southwest", "west", "northwest"];

export function SunSetup({ id, sun, onChange }: SunSetupProps): ReactNode {
  const { place, date, facing } = sun;
  return (
    <div className="sun-setup">
      <PlaceField place={place} onChange={(next) => onChange({ place: next })}>
        <DateField date={date} onChange={(next) => onChange({ date: next })} />
      </PlaceField>
      <div className="sun-field wide">
        <label htmlFor={`${id}-facing`}>
          Top of the plan faces {BEARINGS[Math.round(facing / 45) % BEARINGS.length]} ({facing}°)
        </label>
        <input
          id={`${id}-facing`}
          type="range"
          min={0}
          max={355}
          step={5}
          value={facing}
          onChange={(event) => onChange({ facing: Number(event.target.value) })}
        />
      </div>
    </div>
  );
}
