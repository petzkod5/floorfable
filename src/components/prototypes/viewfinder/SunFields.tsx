import { useId } from "react";
import type { ReactNode } from "react";

import type { SunSettings } from "../../../lib/sun.ts";
import { CitySelect } from "../../sun/CitySelect.tsx";
import type { ChangeSun } from "../../sun/use-day-player.ts";

const BEARINGS = ["north", "northeast", "east", "southeast", "south", "southwest", "west", "northwest"];

type SunFieldsProps = { sun: SunSettings; onChange: ChangeSun };

export function SunFields({ sun, onChange }: SunFieldsProps): ReactNode {
  const id = useId();
  const change = (changes: Partial<SunSettings>): void => onChange((now) => ({ ...now, ...changes }));
  return (
    <>
      <label htmlFor={`${id}-place`}>City</label>
      <CitySelect id={`${id}-place`} place={sun.place} onChange={(place) => change({ place })} />
      <label htmlFor={`${id}-date`}>Date</label>
      <input
        id={`${id}-date`}
        type="date"
        value={sun.date}
        min="1950-01-01"
        max="2050-12-31"
        required
        onChange={(event) => {
          if (event.target.validity.valid) {
            change({ date: event.target.value });
          }
        }}
      />
      <label htmlFor={`${id}-facing`}>Plan top faces</label>
      <select
        id={`${id}-facing`}
        value={Math.round(sun.facing / 45) * 45}
        onChange={(event) => change({ facing: Number(event.target.value) })}
      >
        {BEARINGS.map((bearing, index) => (
          <option key={bearing} value={index * 45}>
            {bearing}
          </option>
        ))}
      </select>
    </>
  );
}
