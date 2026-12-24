import type { ReactNode } from "react";

import type { Tool } from "./tool.ts";
import { panelId } from "./use-open-panel.ts";

export function ToolButton({ tool, isOpen }: { tool: Tool; isOpen: boolean }): ReactNode {
  const { label, Icon, words, shortcut, heldKey, isOn, opens, use } = tool;
  return (
    <button
      type="button"
      className={words === undefined ? "tool" : "tool with-words"}
      aria-label={words === undefined || words === label ? label : `${label}, ${words}`}
      aria-keyshortcuts={shortcut ?? undefined}
      aria-pressed={isOn}
      aria-expanded={opens && isOpen}
      aria-controls={opens && panelId(opens)}
      onClick={use}
    >
      <Icon />
      {words !== undefined && <span className="tool-words">{words}</span>}
      <span className="tip tool-tip" aria-hidden="true">
        {label}
        {shortcut !== null && <kbd>{shortcut}</kbd>}
        {typeof heldKey === "string" && (
          <span>
            hold <kbd>{heldKey}</kbd>
          </span>
        )}
      </span>
    </button>
  );
}
