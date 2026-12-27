import { useId } from "react";
import type { ReactNode } from "react";

import type { Place } from "../../lib/sun.ts";
import { CitySelect } from "./CitySelect.tsx";
import { useMyLocation } from "./use-my-location.ts";

type PlaceFieldProps = { place: Place | null; onChange: (place: Place) => void; children?: ReactNode };

const NOT_SHARED = "Your browser didn't share a location. Pick the nearest city instead.";

export function PlaceField({ place, onChange, children }: PlaceFieldProps): ReactNode {
  const id = useId();
  const { search, look, stop } = useMyLocation(place, onChange);
  const isLooking = search === "looking";
  return (
    <>
      <div className="sun-field">
        <label htmlFor={id}>Nearest city</label>
        <CitySelect id={id} place={place} onChange={onChange} />
      </div>
      {children}
      <button type="button" className="quiet" onClick={isLooking ? stop : look}>
        {isLooking ? "Stop looking" : "Use my location"}
      </button>
      <p role="status">{isLooking && "Finding you…"}</p>
      {search === "failed" && <p role="alert">{NOT_SHARED}</p>}
    </>
  );
}
