import type { ReactNode } from "react";

import { Toggle } from "../../settings/Toggle.tsx";
import { PlaceField } from "../../sun/PlaceField.tsx";
import { SunControls } from "../../sun/SunControls.tsx";
import type { SunControl } from "../use-sun.ts";

export function SunPanel({ daylight }: { daylight: SunControl }): ReactNode {
  const { isOn, asksForCity, sun, shown, timesRestored, toggle, choosePlace, change } = daylight;
  return (
    <>
      <h2>Sunlight</h2>
      <Toggle label="Real sunlight" isOn={isOn} onToggle={() => toggle()} />
      {!shown && <p className="setting-note">{explainLight(isOn)}</p>}
      {isOn && asksForCity && (
        <div className="sun-controls sun-setup">
          <PlaceField place={sun?.place ?? null} onChange={(place) => choosePlace(place)} />
        </div>
      )}
      {shown && <SunControls key={timesRestored} sun={shown} onChange={change} />}
    </>
  );
}

function explainLight(isOn: boolean): string {
  return isOn
    ? "Where is your home? The sun needs a city nearby."
    : "The light is even now, whatever the time. Turn this on to follow the sun over your home.";
}
