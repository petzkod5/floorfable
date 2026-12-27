import { useEffect, useEffectEvent, useRef } from "react";
import type { ReactNode } from "react";

import { CloseIcon } from "../../Icons.tsx";
import { useBorrowedFocus } from "../../use-borrowed-focus.ts";
import { panelId } from "../dock/use-open-panel.ts";

type FurnitureWindowProps = { label: string; onClose: () => void; children: ReactNode };

const ID = panelId("add");
const OPENERS = `[aria-controls="${ID}"]`;

export function FurnitureWindow({ label, onClose, children }: FurnitureWindowProps): ReactNode {
  const box = useRef<HTMLDivElement>(null);
  useBorrowedFocus(box, true);
  const pressSomewhere = useEffectEvent(({ target }: PointerEvent) => {
    if (target instanceof Element && box.current?.contains(target) !== true && !target.closest(OPENERS)) {
      onClose();
    }
  });

  useEffect(() => {
    const listeners = new AbortController();
    document.addEventListener("pointerdown", (event) => pressSomewhere(event), { signal: listeners.signal });
    return () => listeners.abort();
  }, []);

  return (
    <div ref={box} id={ID} className="panel furniture-window" role="dialog" aria-label={label} tabIndex={-1}>
      <div className="panel-scroll">{children}</div>
      <button type="button" className="closes-window" aria-label="Close" onClick={onClose}>
        <CloseIcon />
      </button>
    </div>
  );
}
