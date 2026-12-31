import type { ReactNode } from "react";

export type Command = {
  shortcut: string | null;
  otherShortcut?: string | null;
  isOff?: boolean;
  mayRepeat?: boolean;
  use: () => void;
};

export type Tool = Command & {
  label: string;
  detail: string;
  also?: string;
  Icon: () => ReactNode;
  isOn?: boolean;
  whyOff?: string;
  needsMouse?: boolean;
  needs3d?: boolean;
};
