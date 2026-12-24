import { useThree } from "@react-three/fiber";
import { useEffect } from "react";
import type { RefObject } from "react";

type Labels = RefObject<HTMLDivElement | null>;

const LONGEST_CLICK = 5;
const FINGER_REACH = 8;

export function useLabelPicking(labels: Labels): void {
  const canvas = useThree(({ gl }) => gl.domElement);

  useEffect(() => {
    const listeners = new AbortController();
    const { signal } = listeners;
    let pressed: PointerEvent | null = null;
    let pointed: HTMLElement | null = null;

    const pointAt = (label: HTMLElement | null): void => {
      if (label !== pointed) {
        pointed?.classList.remove("pointed");
        label?.classList.add("pointed");
        canvas.style.cursor = label ? "pointer" : "";
        pointed = label;
      }
    };
    const press = (event: PointerEvent): void => {
      pressed = event.isPrimary && event.button === 0 ? event : null;
    };
    const release = (event: PointerEvent): void => {
      if (pressed?.pointerId === event.pointerId && isClick(pressed, event)) {
        labelUnder(labels, event)?.click();
      }
      pressed = null;
    };

    canvas.addEventListener("pointermove", (event) => pointAt(labelUnder(labels, event)), { signal });
    canvas.addEventListener("pointerleave", () => pointAt(null), { signal });
    canvas.addEventListener("pointerdown", press, { signal });
    globalThis.addEventListener("pointerup", release, { signal });
    return () => {
      listeners.abort();
      pointAt(null);
    };
  }, [canvas, labels]);
}

function isClick(pressed: PointerEvent, released: PointerEvent): boolean {
  return Math.hypot(released.clientX - pressed.clientX, released.clientY - pressed.clientY) < LONGEST_CLICK;
}

function labelUnder(labels: Labels, { clientX, clientY, pointerType }: PointerEvent): HTMLElement | null {
  const box = labels.current;
  if (!box || box.classList.contains("rising")) {
    return null;
  }
  const reach = pointerType === "touch" ? FINGER_REACH : 0;
  const isUnder = (label: HTMLElement): boolean => {
    const { left, right, top, bottom } = label.getBoundingClientRect();
    return clientX >= left - reach && clientX <= right + reach && clientY >= top - reach && clientY <= bottom + reach;
  };
  return (
    [...box.querySelectorAll("button")].findLast(
      (label) => isUnder(label) && label.checkVisibility({ visibilityProperty: true }),
    ) ?? null
  );
}
