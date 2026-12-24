import { useCallback, useId, useState } from "react";
import type { ReactNode } from "react";

import { ChevronIcon, SettingsIcon } from "../Icons.tsx";
import { useCloseOnEscape } from "./use-close-on-escape.ts";

export function SettingsMenu({ children }: { children: ReactNode }): ReactNode {
  const id = useId();
  const [isOpen, setIsOpen] = useState(false);
  const close = useCallback(() => setIsOpen(false), []);
  const { box, toggle } = useCloseOnEscape(isOpen, close);

  return (
    <div className="settings" ref={box} tabIndex={-1}>
      <button
        ref={toggle}
        type="button"
        className="settings-button"
        aria-expanded={isOpen}
        aria-controls={id}
        onClick={() => setIsOpen(!isOpen)}
      >
        <SettingsIcon />
        <span>Settings</span>
        <ChevronIcon />
      </button>
      <div id={id} className="settings-panel" role="group" aria-label="Settings" hidden={!isOpen}>
        <div className="settings-scroll">{children}</div>
      </div>
    </div>
  );
}
