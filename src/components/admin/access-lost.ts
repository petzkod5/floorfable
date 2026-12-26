const LOST = "lost";
const access = new EventTarget();

export function noteAccessLost(): void {
  access.dispatchEvent(new Event(LOST));
}

export function watchAccess(onLost: () => void): () => void {
  access.addEventListener(LOST, onLost);
  return () => access.removeEventListener(LOST, onLost);
}
