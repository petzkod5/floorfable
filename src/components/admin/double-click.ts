const DOUBLE_CLICK_MS = 500;
let changedAt = -Infinity;

export function noteButtonsChanged(): void {
  changedAt = performance.now();
}

export function isDoubleClick(): boolean {
  return performance.now() - changedAt < DOUBLE_CLICK_MS;
}
