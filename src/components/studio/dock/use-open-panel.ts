import { useCallback, useEffect, useState } from "react";

import { freeMouse } from "../../held-mouse.ts";

export type PanelName =
  | "home"
  | "tools"
  | "rooms"
  | "add"
  | "draw"
  | "flooring"
  | "roof"
  | "design"
  | "time"
  | "assistant"
  | "settings";
export type OpenPanel = {
  name: PanelName | null;
  open: (name: PanelName) => void;
  toggle: (name: PanelName) => void;
  close: () => void;
  leave: (name: PanelName) => void;
};

export function useOpenPanel(): OpenPanel {
  const [name, setName] = useState<PanelName | null>(null);
  const close = useCallback(() => setName(null), []);

  useEffect(() => {
    if (name === null) {
      return;
    }
    const panel = `#${panelId(name)}`;
    freeMouse();
    function closeOnEscape(event: KeyboardEvent): void {
      const isShown = document.querySelector(panel)?.checkVisibility() === true;
      const isPieceFirst = name === "add" && document.querySelector(".plan-held") !== null;
      if (event.key === "Escape" && !event.defaultPrevented && isShown && !isPieceFirst) {
        event.stopPropagation();
        close();
      }
    }
    document.addEventListener("keydown", closeOnEscape);
    return () => document.removeEventListener("keydown", closeOnEscape);
  }, [name, close]);

  return {
    name,
    open: setName,
    toggle: (wanted) => setName((now) => (now === wanted ? null : wanted)),
    close,
    leave: (left) => setName((now) => (now === left ? null : now)),
  };
}

export function panelId(name: PanelName): string {
  return `${name}-panel`;
}
