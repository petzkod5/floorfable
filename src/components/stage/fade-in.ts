import { prefersStillness } from "./prefers-stillness.ts";

const FADE_MILLISECONDS = 320;

export function fadeIn(element: HTMLElement): void {
  if (!prefersStillness()) {
    element.animate({ opacity: [0, 1] }, { duration: FADE_MILLISECONDS, easing: "ease-out" });
  }
}
