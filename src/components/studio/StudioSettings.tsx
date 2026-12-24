import type { ReactNode } from "react";

import { GraphicsSettings } from "../quality/GraphicsSettings.tsx";
import { SettingsMenu } from "../settings/SettingsMenu.tsx";
import { DaylightSettings } from "../sun/DaylightSettings.tsx";
import type { SunControl } from "./use-sun.ts";

export function StudioSettings({ daylight }: { daylight: SunControl }): ReactNode {
  const { isOn, sun, timesRestored, toggle, change } = daylight;
  return (
    <SettingsMenu>
      <DaylightSettings key={timesRestored} on={isOn} sun={sun} onToggle={toggle} onChange={change} />
      <GraphicsSettings />
    </SettingsMenu>
  );
}
