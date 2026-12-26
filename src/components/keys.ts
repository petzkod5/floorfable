const PAGE_KEYS = new Set(["PageUp", "PageDown"]);
const ARROW_KEYS = new Set(["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"]);

export function isInFormControl({ target }: KeyboardEvent): boolean {
  return (
    target instanceof HTMLInputElement || target instanceof HTMLSelectElement || target instanceof HTMLTextAreaElement
  );
}

export function isTyping(event: KeyboardEvent): boolean {
  const isSlider = event.target instanceof HTMLInputElement && event.target.type === "range";
  return isInFormControl(event) && (!isSlider || PAGE_KEYS.has(event.key));
}

export function isForFocusedControl({ key, target }: KeyboardEvent): boolean {
  const isElsewhere = target instanceof Element && target !== document.body && target.closest(".view-pad") === null;
  return ARROW_KEYS.has(key) && isElsewhere;
}

export function isPointed(event: MouseEvent): boolean {
  const isFromPointer = !(event instanceof PointerEvent) || event.pointerType !== "";
  return event.detail > 0 && isFromPointer;
}

export function hasModifier({ metaKey, ctrlKey, altKey }: KeyboardEvent): boolean {
  return metaKey || ctrlKey || altKey;
}
