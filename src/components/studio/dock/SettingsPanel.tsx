import type { ReactNode } from "react";

import { ConnectedApps } from "../../connected-apps/ConnectedApps.tsx";
import { GraphicsSettings } from "../../quality/GraphicsSettings.tsx";
import { SettingsSection } from "../../settings/SettingsSection.tsx";
import { Toggle } from "../../settings/Toggle.tsx";
import { SmallLinks } from "../../SmallLinks.tsx";
import { PlaceField } from "../../sun/PlaceField.tsx";
import { Switch } from "../../Switch.tsx";
import type { SunControl } from "../use-sun.ts";
import { showViewButtons, useViewButtons } from "../view-pad/view-buttons.ts";
import type { ViewSettings } from "../view-settings.ts";
import { KeyboardSettings } from "./KeyboardSettings.tsx";

export function SettingsPanel({ settings }: { settings: ViewSettings }): ReactNode {
  const { units, changeUnits, daylight } = settings;
  const hasViewButtons = useViewButtons();
  return (
    <>
      <h2>Settings</h2>
      <SettingsSection title="Daylight">
        <Toggle label="Real sunlight" isOn={daylight.isOn} onToggle={() => daylight.toggle()} />
        <p className="setting-note">{explainLight(daylight)}</p>
        {daylight.isOn && daylight.asksForCity && (
          <div className="sun-controls sun-setup">
            <PlaceField place={daylight.sun?.place ?? null} onChange={(place) => daylight.choosePlace(place)} />
          </div>
        )}
      </SettingsSection>
      <SettingsSection title="Units">
        <div className="setting">
          <span>Sizes in</span>
          <Switch
            label="Units"
            options={[
              { value: "ft", label: "Feet" },
              { value: "m", label: "Meters" },
            ]}
            value={units}
            onChange={changeUnits}
          />
        </div>
      </SettingsSection>
      <SettingsSection title="View">
        <Toggle
          label="Buttons to turn the view"
          isOn={hasViewButtons}
          onToggle={() => showViewButtons(!hasViewButtons)}
        />
        <p className="setting-note">Turn, tilt and zoom with single taps, without dragging.</p>
      </SettingsSection>
      <KeyboardSettings />
      <GraphicsSettings />
      <ConnectedApps />
      <SmallLinks />
    </>
  );
}

function explainLight({ isOn, shown }: SunControl): string {
  if (shown) {
    return "Set the time and the place with the sun in the dock.";
  }
  return isOn ? "Where is your home? The sun needs a city nearby." : "Even light, whatever the time.";
}
