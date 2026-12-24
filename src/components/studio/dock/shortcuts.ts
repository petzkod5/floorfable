type Modifiers = Pick<KeyboardEvent, "ctrlKey" | "metaKey" | "shiftKey" | "altKey">;

export function isPressed(shortcut: string, event: KeyboardEvent): boolean {
  const parts = shortcut.split("+");
  const key = parts.at(-1) ?? "";
  return (
    holdsModifiers(parts, event) && (event.key.toUpperCase() === key.toUpperCase() || event.code === `Digit${key}`)
  );
}

export function keyLabel(shortcut: string, isApple: boolean): string {
  return isApple
    ? shortcut.replace("Command+Shift+", "⇧⌘").replace("Command+", "⌘")
    : shortcut.replace("Command+", "Ctrl+");
}

export function keyForScreenReader(shortcut: string, isApple: boolean): string {
  return shortcut.replace("Command+", isApple ? "Meta+" : "Control+");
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
