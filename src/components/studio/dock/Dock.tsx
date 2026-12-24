import type { CSSProperties, ReactNode } from "react";

import type { Tool } from "./tool.ts";
import { ToolButton } from "./ToolButton.tsx";
import type { PanelName } from "./use-open-panel.ts";

type Counts = CSSProperties & Record<"--tools" | "--second-row", number>;

const GROUPS = ["View", "Changes", "Tools", "Photos"];

export function Dock({ tools, open }: { tools: Tool[][]; open: PanelName | null }): ReactNode {
  const counts: Counts = { "--tools": tools.flat().length, "--second-row": tools.slice(2).flat().length };
  return (
    <div className="dock" style={counts}>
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
