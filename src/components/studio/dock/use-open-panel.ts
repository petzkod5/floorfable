import { useCallback, useEffect, useState } from "react";

import { freeMouse } from "../../held-mouse.ts";

export type PanelName = "rooms" | "time" | "settings";
export type OpenPanel = { name: PanelName | null; toggle: (name: PanelName) => void; close: () => void };

export function useOpenPanel(): OpenPanel {
  const [name, setName] = useState<PanelName | null>(null);
  const close = useCallback(() => setName(null), []);

  useEffect(() => {
    if (name === null) {
      return;
    }
    freeMouse();
    function closeOnEscape(event: KeyboardEvent): void {
      if (event.key === "Escape") {
        event.stopPropagation();
        close();
      }
    }
    document.addEventListener("keydown", closeOnEscape);
    return () => document.removeEventListener("keydown", closeOnEscape);
  }, [name, close]);

  return { name, toggle: (wanted) => setName((now) => (now === wanted ? null : wanted)), close };
}

export function panelId(name: PanelName): string {
  return `${name}-panel`;
}
