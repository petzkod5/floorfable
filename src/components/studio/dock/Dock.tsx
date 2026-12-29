import type { ReactNode } from "react";

import type { StudioParts } from "../studio-parts.ts";
import { FloorMenu } from "./FloorMenu.tsx";
import type { ToolKey } from "./studio-tools.ts";
import { ToolButton } from "./ToolButton.tsx";
import { ToolsButton } from "./ToolsButton.tsx";
import { useTipDismissal } from "./use-tip-dismissal.ts";

const VIEWS: readonly ToolKey[] = ["plan", "model", "walk"];
const CHANGES: readonly ToolKey[] = ["undo", "redo"];

export function Dock({ studio }: { studio: StudioParts }): ReactNode {
  const { toolbox, floors, panel } = studio;
  useTipDismissal();
  return (
    <div className="dock">
      <div className="dock-group" role="group" aria-label="View">
        {VIEWS.map((key) => (
          <ToolButton key={key} tool={toolbox(key)} hasWords />
        ))}
      </div>
      {floors.stops.length > 1 && <FloorMenu floors={floors} />}
      <div className="dock-group" role="group" aria-label="Changes">
        {CHANGES.map((key) => (
          <ToolButton key={key} tool={toolbox(key)} hasWords={false} />
        ))}
      </div>
      <div className="dock-group tools-group">
        <ToolsButton panel={panel} />
      </div>
    </div>
  );
}
