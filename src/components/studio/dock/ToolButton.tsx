import type { ReactNode } from "react";

import { keyForScreenReader, keyLabel } from "./shortcuts.ts";
import type { Tool } from "./tool.ts";
import { useIsApple } from "./use-is-apple.ts";
import { panelId } from "./use-open-panel.ts";

export function ToolButton({ tool, isOpen }: { tool: Tool; isOpen: boolean }): ReactNode {
  const { label, Icon, words, isOn, isOff, whyOff, opens, use } = tool;
  const isApple = useIsApple();
  return (
    <button
      type="button"
      className={words === undefined ? "tool" : "tool with-words"}
      aria-label={[...new Set([label, words, whyOff])].filter(Boolean).join(", ")}
      aria-keyshortcuts={keysOf(tool, isApple)}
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

function keysOf({ shortcut, otherShortcut }: Tool, isApple: boolean): string | undefined {
  const keys = [shortcut, otherShortcut].filter((one) => typeof one === "string");
  return keys.length > 0 ? keys.map((one) => keyForScreenReader(one, isApple)).join(" ") : undefined;
}

function ToolTip({ tool: { label, shortcut, heldKey, whyOff }, isApple }: { tool: Tool; isApple: boolean }): ReactNode {
  return (
    <span className="tip tool-tip" aria-hidden="true">
      {label} {whyOff}
      {shortcut !== null && <kbd>{keyLabel(shortcut, isApple)}</kbd>}
      {typeof heldKey === "string" && (
        <span>
          hold <kbd>{heldKey}</kbd>
        </span>
      )}
    </span>
  );
}
