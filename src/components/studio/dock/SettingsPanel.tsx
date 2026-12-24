import type { ReactNode } from "react";

import { GraphicsSettings } from "../../quality/GraphicsSettings.tsx";
import { SettingsSection } from "../../settings/SettingsSection.tsx";
import { Switch } from "../../Switch.tsx";
import type { ViewSettings } from "../view-settings.ts";

export function SettingsPanel({ settings }: { settings: ViewSettings }): ReactNode {
  const { units, changeUnits, daylight } = settings;
  return (
    <>
      <SettingsSection title="Daylight">
        <button
          type="button"
          role="switch"
          aria-checked={daylight.isOn}
          className="sun-toggle"
          onClick={() => daylight.toggle()}
        >
          Real sunlight
        </button>
        <p className="setting-note">
          {daylight.isOn ? "Set the time and the place with the sun in the dock." : "Even light, whatever the time."}
        </p>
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
      <GraphicsSettings />
    </>
  );
}
