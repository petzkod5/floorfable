import type { ReactNode } from "react";

import { keyForScreenReader, keyLabel } from "./shortcuts.ts";
import type { Tool } from "./tool.ts";
import { useIsApple } from "./use-is-apple.ts";
import { panelId } from "./use-open-panel.ts";

export function ToolButton({ tool, isOpen }: { tool: Tool; isOpen: boolean }): ReactNode {
  const { label, Icon, words, shortcut, isOn, isOff, opens, use } = tool;
  const isApple = useIsApple();
  return (
    <button
      type="button"
      className={words === undefined ? "tool" : "tool with-words"}
      aria-label={words === undefined || words === label ? label : `${label}, ${words}`}
      aria-keyshortcuts={shortcut === null ? undefined : keyForScreenReader(shortcut, isApple)}
      aria-disabled={isOff}
      aria-pressed={isOn}
      aria-expanded={opens && isOpen}
      aria-controls={opens && panelId(opens)}
      onClick={isOff === true ? undefined : use}
    >
      <Icon />
      {words !== undefined && <span className="tool-words">{words}</span>}
      <ToolTip tool={tool} isApple={isApple} />
    </button>
  );
}

function ToolTip({ tool: { label, shortcut, heldKey }, isApple }: { tool: Tool; isApple: boolean }): ReactNode {
  return (
    <span className="tip tool-tip" aria-hidden="true">
      {label}
      {shortcut !== null && <kbd>{keyLabel(shortcut, isApple)}</kbd>}
      {typeof heldKey === "string" && (
        <span>
          hold <kbd>{heldKey}</kbd>
        </span>
      )}
    </span>
  );
}
