export function isMouseHeld(): boolean {
  return document.pointerLockElement instanceof Element;
}

export function freeMouse(): void {
  if (isMouseHeld()) {
    document.exitPointerLock();
  }
}
