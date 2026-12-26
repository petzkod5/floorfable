import type { Command } from "./tool.ts";

const SIGNS = new Map([
  ["Plus", ["+", "="]],
  ["-", ["-", "−"]],
]);
const LABELS = new Map([
  ["Plus", "+"],
  ["-", "−"],
  ["ArrowLeft", "←"],
  ["ArrowRight", "→"],
  ["ArrowUp", "↑"],
  ["ArrowDown", "↓"],
]);
const BY_POSITION = /^Key(?=[A-Z]$)/u;
const SINGLE_KEY = /^(?:.|Key[A-Z]|Plus)$/u;

type Modifiers = Pick<KeyboardEvent, "ctrlKey" | "metaKey" | "shiftKey" | "altKey">;

export function isPressed(shortcut: string, event: KeyboardEvent): boolean {
  const parts = shortcut.split("+");
  const key = parts.at(-1) ?? "";
  return holdsModifiers(parts, event) && isKey(key, event);
}

function isKey(name: string, { key, code }: KeyboardEvent): boolean {
  if (BY_POSITION.test(name)) {
    return code === name;
  }
  return key.toUpperCase() === name.toUpperCase() || code === `Digit${name}` || SIGNS.get(name)?.includes(key) === true;
}

export function keyLabel(shortcut: string, isApple: boolean): string {
  const named = LABELS.get(shortcut) ?? shortcut.replace(BY_POSITION, "");
  return isApple ? named.replace("Command+Shift+", "⇧⌘").replace("Command+", "⌘") : named.replace("Command+", "Ctrl+");
}

function keyForScreenReader(shortcut: string, isApple: boolean): string {
  return shortcut.replace(BY_POSITION, "").replace("Command+", isApple ? "Meta+" : "Control+");
}

export function keysForScreenReader({ shortcut, otherShortcut }: Command, isApple: boolean): string | undefined {
  const keys = [shortcut, otherShortcut].filter((one) => typeof one === "string");
  return keys.length > 0 ? keys.map((one) => keyForScreenReader(one, isApple)).join(" ") : undefined;
}

export function withoutSingleKeys<Kind extends Command>(command: Kind): Kind {
  const { shortcut, otherShortcut } = command;
  return { ...command, shortcut: unlessSingle(shortcut), otherShortcut: unlessSingle(otherShortcut) };
}

function unlessSingle(shortcut: string | null | undefined): string | null {
  return typeof shortcut === "string" && !SINGLE_KEY.test(shortcut) ? shortcut : null;
}

function holdsModifiers(parts: string[], { ctrlKey, metaKey, shiftKey, altKey }: Modifiers): boolean {
  if (altKey) {
    return false;
  }
  if (parts.includes("Control")) {
    return ctrlKey && !metaKey && !shiftKey;
  }
  if (parts.includes("Command")) {
    return (ctrlKey || metaKey) && shiftKey === parts.includes("Shift");
  }
  return !ctrlKey && !metaKey;
}
