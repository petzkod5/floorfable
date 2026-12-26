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

export function keyForScreenReader(shortcut: string, isApple: boolean): string {
  return shortcut.replace(BY_POSITION, "").replace("Command+", isApple ? "Meta+" : "Control+");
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
