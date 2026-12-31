import type { ReactNode } from "react";

import { keyLabel, keysForScreenReader } from "./shortcuts.ts";
import type { Tool } from "./tool.ts";
import { useIsApple } from "./use-is-apple.ts";

export function ToolButton({ tool, hasWords }: { tool: Tool; hasWords: boolean }): ReactNode {
  const { label, Icon, isOn, isOff, whyOff, use } = tool;
  const isApple = useIsApple();
  return (
    <button
      type="button"
      className={hasWords ? "tool with-words" : "tool"}
      aria-label={isOff === true && whyOff !== undefined ? `${label}, ${whyOff}` : label}
      aria-keyshortcuts={keysForScreenReader(tool, isApple)}
      aria-disabled={isOff}
      aria-pressed={isOn}
      onClick={isOff === true ? undefined : use}
    >
      <Icon />
      {hasWords && <span className="tool-words">{label}</span>}
      <ToolTip tool={tool} isApple={isApple} />
    </button>
  );
}

function ToolTip({ tool: { label, shortcut, isOff, whyOff }, isApple }: { tool: Tool; isApple: boolean }): ReactNode {
  return (
    <span className="tip tool-tip" aria-hidden="true">
      {label} {isOff === true && whyOff}
      {shortcut !== null && <kbd>{keyLabel(shortcut, isApple)}</kbd>}
    </span>
  );
}
