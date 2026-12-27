import { useRef } from "react";
import type { ReactNode, RefObject } from "react";

import { useBorrowedFocus } from "../../use-borrowed-focus.ts";
import { panelId } from "./use-open-panel.ts";
import type { PanelName } from "./use-open-panel.ts";

type DockPanelProps = {
  name: PanelName;
  label: string;
  open: PanelName | null;
  toggle?: RefObject<HTMLElement | null>;
  children: ReactNode;
};

export function DockPanel({ name, label, open, toggle, children }: DockPanelProps): ReactNode {
  const isOpen = open === name;
  const box = useRef<HTMLDivElement>(null);

  useBorrowedFocus(box, isOpen, toggle);

  return (
    <div
      ref={box}
      id={panelId(name)}
      className={`panel dock-panel ${name}`}
      role="group"
      aria-label={label}
      tabIndex={-1}
      hidden={!isOpen}
    >
      <div className="panel-scroll">{children}</div>
    </div>
  );
}
