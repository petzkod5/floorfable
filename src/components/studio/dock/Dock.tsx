import type { CSSProperties, ReactNode } from "react";

import { useIsTouch } from "../../use-is-touch.ts";
import type { Tool } from "./tool.ts";
import { ToolButton } from "./ToolButton.tsx";
import type { PanelName } from "./use-open-panel.ts";
import { useTipDismissal } from "./use-tip-dismissal.ts";

type Counts = CSSProperties & Record<"--tools" | "--second-row", number>;

const GROUPS = ["View", "Changes", "Tools", "Photos"];

export function Dock({ tools: all, open }: { tools: Tool[][]; open: PanelName | null }): ReactNode {
  const isTouch = useIsTouch();
  useTipDismissal();
  const tools = all.map((group) => group.filter(({ needsMouse }) => needsMouse !== true || !isTouch));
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
