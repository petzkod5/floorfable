export function isInFormControl({ target }: KeyboardEvent): boolean {
  return (
    target instanceof HTMLInputElement || target instanceof HTMLSelectElement || target instanceof HTMLTextAreaElement
  );
}

export function isTyping(event: KeyboardEvent): boolean {
  const isSlider = event.target instanceof HTMLInputElement && event.target.type === "range";
  return isInFormControl(event) && !isSlider;
}

export function hasModifier({ metaKey, ctrlKey, altKey }: KeyboardEvent): boolean {
  return metaKey || ctrlKey || altKey;
}
