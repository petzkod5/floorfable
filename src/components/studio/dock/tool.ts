import type { ReactNode } from "react";

import type { PanelName } from "./use-open-panel.ts";

export type Command = {
  shortcut: string | null;
  otherShortcut?: string | null;
  isOff?: boolean;
  mayRepeat?: boolean;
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
  needs3d?: boolean;
};
