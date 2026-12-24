import type { CSSProperties, ReactNode } from "react";

import type { Tool } from "./tool.ts";
import { ToolButton } from "./ToolButton.tsx";
import type { PanelName } from "./use-open-panel.ts";

type Counts = CSSProperties & Record<"--tools" | "--views", number>;

const GROUPS = ["View", "Tools", "Photos"];

export function Dock({ tools, open }: { tools: Tool[][]; open: PanelName | null }): ReactNode {
  const counts: Counts = { "--tools": tools.flat().length, "--views": tools[0]?.length ?? 0 };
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
