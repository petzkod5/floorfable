import { useEffect } from "react";

const POINTED_OR_FOCUSED = ".tool:is(:hover, :focus-visible)";

export function useTipDismissal(): void {
  useEffect(() => {
    const listeners = new AbortController();
    globalThis.addEventListener("keydown", hideTipsFirst, { signal: listeners.signal, capture: true });
    return () => listeners.abort();
  }, []);
}

function hideTipsFirst(event: KeyboardEvent): void {
  if (event.key !== "Escape") {
    return;
  }
  const tools = [...document.querySelectorAll<HTMLElement>(POINTED_OR_FOCUSED)].filter((tool) => showsTip(tool));
  if (tools.length > 0) {
    event.stopImmediatePropagation();
  }
  for (const tool of tools) {
    hideTip(tool);
  }
}

function showsTip(tool: HTMLElement): boolean {
  return tool.querySelector(".tip")?.checkVisibility({ visibilityProperty: true }) === true;
}

function hideTip(tool: HTMLElement): void {
  const listeners = new AbortController();
  const allowTip = (): void => {
    delete tool.dataset["tipOff"];
    listeners.abort();
  };
  tool.dataset["tipOff"] = "";
  tool.addEventListener("pointerenter", allowTip, { signal: listeners.signal });
  tool.addEventListener("focus", allowTip, { signal: listeners.signal });
}
