export function isMouseHeld(): boolean {
  return document.pointerLockElement instanceof Element;
}

export function freeMouse(): void {
  if (isMouseHeld()) {
    document.exitPointerLock();
  }
}

export function isHeldBy(canvas: HTMLCanvasElement): boolean {
  return document.pointerLockElement === canvas;
}

export async function holdMouse(canvas: HTMLCanvasElement, leaving: AbortSignal): Promise<void> {
  const answer = letGoIfLeft(canvas, leaving);
  try {
    await canvas.requestPointerLock();
  } catch (error) {
    answer.abort();
    console.info("The browser kept the mouse, so drag to look around.", error);
  }
}

function letGoIfLeft(canvas: HTMLCanvasElement, leaving: AbortSignal): AbortController {
  const answer = new AbortController();
  const hearAnswer = (): void => {
    answer.abort();
    if (leaving.aborted && isHeldBy(canvas)) {
      freeMouse();
    }
  };
  document.addEventListener("pointerlockchange", hearAnswer, { signal: answer.signal });
  document.addEventListener("pointerlockerror", hearAnswer, { signal: answer.signal });
  return answer;
}
