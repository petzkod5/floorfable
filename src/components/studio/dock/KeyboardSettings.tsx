import type { ReactNode } from "react";

import { SettingsSection } from "../../settings/SettingsSection.tsx";
import { Toggle } from "../../settings/Toggle.tsx";
import { allowSingleKeys, useSingleKeys } from "../../single-keys.ts";

export function KeyboardSettings(): ReactNode {
  const hasSingleKeys = useSingleKeys();
  return (
    <SettingsSection title="Keyboard">
      <Toggle label="Single-key shortcuts" isOn={hasSingleKeys} onToggle={() => allowSingleKeys(!hasSingleKeys)} />
      <p className="setting-note">
        Such as F for the furniture or P for a photo. The keys for walking and for undo always work.
      </p>
    </SettingsSection>
  );
}
