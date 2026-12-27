import type { ReactNode } from "react";

import type { AccessSettings } from "../../lib/access-rules.ts";
import { ChevronIcon } from "../Icons.tsx";
import { describeSettings } from "./words.ts";

type SettingsLineProps = {
  settings: AccessSettings | null;
  warning: string;
  opens: string;
  isOpen: boolean;
  onToggle: () => void;
};

export function SettingsLine({ settings, warning, opens, isOpen, onToggle }: SettingsLineProps): ReactNode {
  return (
    <button
      type="button"
      className="desk-settings-line"
      data-off={settings?.isSignInOn === false || undefined}
      aria-expanded={isOpen}
      aria-controls={opens}
      onClick={onToggle}
    >
      <span>
        <span className="sr-only">Settings: </span>
        {describeSettings(settings)}
        {warning}
      </span>
      <ChevronIcon />
    </button>
  );
}
