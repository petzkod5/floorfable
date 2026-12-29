import { useState } from "react";
import type { ReactNode } from "react";

import { useIsTouch } from "../../use-is-touch.ts";
import { keyLabel, keysForScreenReader } from "../dock/shortcuts.ts";
import type { Toolbox } from "../dock/studio-tools.ts";
import type { Tool } from "../dock/tool.ts";
import { useIsApple } from "../dock/use-is-apple.ts";
import { isMatch, TOOL_GROUPS } from "./tool-groups.ts";

type ToolGroupsProps = { toolbox: Toolbox; query: string; onUse?: () => void };

export function ToolGroups({ toolbox, query, onUse }: ToolGroupsProps): ReactNode {
  const isTouch = useIsTouch();
  return (
    <div className="tool-groups">
      <ToolTile tool={toolbox("select")} query={query} onUse={onUse} />
      {TOOL_GROUPS.map(({ label, keys }) => (
        <ToolGroup
          key={label}
          label={label}
          tools={keys.map((key) => toolbox(key)).filter(({ needsMouse }) => needsMouse !== true || !isTouch)}
          query={query}
          onUse={onUse}
        />
      ))}
    </div>
  );
}

type TileProps = { query: string; onUse: (() => void) | undefined };

function ToolGroup({ label, tools, query, onUse }: TileProps & { label: string; tools: Tool[] }): ReactNode {
  const [isFolded, setIsFolded] = useState(false);
  const isOpen = !isFolded || query !== "";
  return (
    <section aria-label={label}>
      <button type="button" className="folds-group" aria-expanded={isOpen} onClick={() => setIsFolded(!isFolded)}>
        {label}
      </button>
      {isOpen && (
        <div className="tool-tiles">
          {tools.map((tool) => (
            <ToolTile key={tool.label} tool={tool} query={query} onUse={onUse} />
          ))}
        </div>
      )}
    </section>
  );
}

function ToolTile({ tool, query, onUse }: TileProps & { tool: Tool }): ReactNode {
  const { label, Icon, isOn, isOff = false, use } = tool;
  const isApple = useIsApple();
  return (
    <button
      type="button"
      className="tool-tile"
      data-dim={query !== "" && !isMatch(tool, query) ? "" : undefined}
      title={describeTool(tool, isApple)}
      aria-keyshortcuts={keysForScreenReader(tool, isApple)}
      aria-pressed={isOn}
      aria-disabled={isOff}
      onClick={() => {
        if (!isOff) {
          onUse?.();
          use();
        }
      }}
    >
      <Icon />
      <span>{label}</span>
    </button>
  );
}

function describeTool({ label, detail, shortcut, isOff, whyOff }: Tool, isApple: boolean): string {
  const keys = shortcut === null ? "" : ` (${keyLabel(shortcut, isApple)})`;
  const news = isOff === true ? whyOff : undefined;
  return `${label}${keys}: ${news ?? detail}`;
}
