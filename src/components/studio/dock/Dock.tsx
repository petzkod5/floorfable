import type { ReactNode } from "react";

import type { Tool } from "./tool.ts";
import { ToolButton } from "./ToolButton.tsx";
import type { PanelName } from "./use-open-panel.ts";

const GROUPS = ["View", "Tools", "Photos"];

export function Dock({ tools, open }: { tools: Tool[][]; open: PanelName | null }): ReactNode {
  return (
    <div className="dock">
      {tools.map((group, index) => (
        <div key={GROUPS[index]} className="dock-group" role="group" aria-label={GROUPS[index]}>
          {group.map((tool) => (
            <ToolButton key={tool.label} tool={tool} isOpen={tool.opens !== undefined && tool.opens === open} />
          ))}
        </div>
      ))}
    </div>
  );
}
