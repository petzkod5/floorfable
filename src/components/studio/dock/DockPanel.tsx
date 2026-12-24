import { useRef } from "react";
import type { ReactNode } from "react";

import { useBorrowedFocus } from "../../use-borrowed-focus.ts";
import { panelId } from "./use-open-panel.ts";
import type { PanelName } from "./use-open-panel.ts";

type DockPanelProps = { name: PanelName; label: string; open: PanelName | null; children: ReactNode };

export function DockPanel({ name, label, open, children }: DockPanelProps): ReactNode {
  const isOpen = open === name;
  const box = useRef<HTMLDivElement>(null);

  useBorrowedFocus(box, isOpen);

  return (
    <div
      ref={box}
      id={panelId(name)}
      className={`dock-panel ${name}`}
      role="group"
      aria-label={label}
      tabIndex={-1}
      hidden={!isOpen}
    >
      <div className="panel-scroll">{children}</div>
    </div>
  );
}
