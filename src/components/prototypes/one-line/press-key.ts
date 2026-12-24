import type { KeyboardEvent } from "react";

import type { Command } from "./commands.ts";

type CommandKeys = {
  found: Command[];
  chosen: number;
  onChoose: (index: number) => void;
  onRun: (command: Command) => void;
  onClose: () => void;
};

const STEPS = new Map([
  ["ArrowDown", 1],
  ["ArrowUp", -1],
]);

export function pressKey(event: KeyboardEvent, { found, chosen, onChoose, onRun, onClose }: CommandKeys): void {
  const by = STEPS.get(event.key);
  const command = found[Math.max(chosen, 0)];
  if (event.key === "Escape") {
    event.nativeEvent.stopImmediatePropagation();
    onClose();
  } else if (command && by !== undefined) {
    event.preventDefault();
    const from = by < 0 ? Math.max(chosen, 0) : chosen;
    onChoose((from + by + found.length) % found.length);
  } else if (command && event.key === "Enter") {
    onRun(command);
  }
}
