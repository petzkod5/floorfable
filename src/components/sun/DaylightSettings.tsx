import type { ReactNode } from "react";

import type { SunSettings } from "../../lib/sun.ts";
import { SettingsSection } from "../settings/SettingsSection.tsx";
import { SunControls } from "./SunControls.tsx";
import type { ChangeSun } from "./use-day-player.ts";

type DaylightSettingsProps = { on: boolean; sun: SunSettings | null; onToggle: () => void; onChange: ChangeSun };

export function DaylightSettings({ on, sun, onToggle, onChange }: DaylightSettingsProps): ReactNode {
  return (
    <SettingsSection title="Daylight">
      <button type="button" role="switch" aria-checked={on} className="sun-toggle" onClick={onToggle}>
        <span>Real sunlight</span>
      </button>
      {on && sun && <SunControls sun={sun} onChange={onChange} />}
    </SettingsSection>
  );
}
