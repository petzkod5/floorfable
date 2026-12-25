import type { ReactNode } from "react";

import type { PanelName } from "./use-open-panel.ts";

export const MODE_IN_USE = '.tool.with-words[aria-pressed="true"]';

export type Command = {
  shortcut: string | null;
  otherShortcut?: string;
  isOff?: boolean;
  use: () => void;
};

export type Tool = Command & {
  label: string;
  Icon: () => ReactNode;
  words?: string;
  heldKey?: string | null;
  isOn?: boolean;
  whyOff?: string;
  opens?: PanelName;
  needsMouse?: boolean;
};
