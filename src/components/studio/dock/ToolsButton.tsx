import type { ReactNode } from "react";

import { CloseIcon } from "../../Icons.tsx";
import { useSingleKeys } from "../../single-keys.ts";
import { changeBench, FIND_FIELD, useIsBenchShown } from "../bench/bench-place.ts";
import { PanelIcon } from "../ToolIcons.tsx";
import { useIsCompact } from "../use-is-compact.ts";
import { withoutSingleKeys } from "./shortcuts.ts";
import type { Tool } from "./tool.ts";
import { ToolButton } from "./ToolButton.tsx";
import type { OpenPanel } from "./use-open-panel.ts";
import { useShortcuts } from "./use-shortcuts.ts";

const SHOW_OR_HIDE = "H";

export function ToolsButton({ panel }: { panel: OpenPanel }): ReactNode {
  const isCompact = useIsCompact();
  const isBenchShown = useIsBenchShown();
  const hasSingleKeys = useSingleKeys();
  const isShown = isCompact ? panel.name !== null && panel.name !== "home" : isBenchShown;

  function show(): void {
    if (isCompact) {
      panel.open("tools");
    } else {
      changeBench({ isHidden: false });
    }
  }

  function hide(): void {
    panel.close();
    if (!isCompact) {
      changeBench({ isHidden: true });
    }
  }

  function find(): void {
    show();
    requestAnimationFrame(() => document.querySelector<HTMLElement>(`#${FIND_FIELD}`)?.focus());
  }

  const tools: Tool = {
    label: "Tools",
    detail: isShown ? "Hide the tools" : "Show the tools",
    shortcut: SHOW_OR_HIDE,
    Icon: isCompact && isShown ? CloseIcon : PanelIcon,
    isOn: isShown,
    use: isShown ? hide : show,
  };
  const commands = [tools, { shortcut: "/", otherShortcut: "Command+K", use: find }];
  useShortcuts(hasSingleKeys ? commands : commands.map((command) => withoutSingleKeys(command)));
  return <ToolButton tool={hasSingleKeys ? tools : { ...tools, shortcut: null }} hasWords />;
}
