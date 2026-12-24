import { useCallback, useEffect, useState } from "react";

export type PanelName = "rooms" | "time" | "settings";
export type OpenPanel = { name: PanelName | null; toggle: (name: PanelName) => void; close: () => void };

export function useOpenPanel(): OpenPanel {
  const [name, setName] = useState<PanelName | null>(null);
  const close = useCallback(() => setName(null), []);
  const isOpen = name !== null;

  useEffect(() => {
    if (!isOpen) {
      return;
    }
    document.exitPointerLock();
    function closeOnEscape(event: KeyboardEvent): void {
      if (event.key === "Escape") {
        event.stopPropagation();
        close();
      }
    }
    document.addEventListener("keydown", closeOnEscape);
    return () => document.removeEventListener("keydown", closeOnEscape);
  }, [isOpen, close]);

  return { name, toggle: (wanted) => setName((now) => (now === wanted ? null : wanted)), close };
}

export function panelId(name: PanelName): string {
  return `${name}-panel`;
}
