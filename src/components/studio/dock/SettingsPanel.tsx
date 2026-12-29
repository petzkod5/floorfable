import type { ReactNode } from "react";

import { ConnectedApps } from "../../connected-apps/ConnectedApps.tsx";
import { GraphicsSettings } from "../../quality/GraphicsSettings.tsx";
import { SettingsSection } from "../../settings/SettingsSection.tsx";
import { Toggle } from "../../settings/Toggle.tsx";
import { SmallLinks } from "../../SmallLinks.tsx";
import { Switch } from "../../Switch.tsx";
import { showViewButtons, useViewButtons } from "../view-pad/view-buttons.ts";
import type { ViewSettings } from "../view-settings.ts";
import { KeyboardSettings } from "./KeyboardSettings.tsx";

export function SettingsPanel({ settings }: { settings: ViewSettings }): ReactNode {
  const { units, changeUnits } = settings;
  const hasViewButtons = useViewButtons();
  return (
    <>
      <h2>Settings</h2>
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
