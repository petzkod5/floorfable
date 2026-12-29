import { useRef } from "react";
import type { KeyboardEvent, PointerEvent } from "react";

import { changeBench, EDGE_GAP, getBench, widthOfBench } from "./bench-place.ts";

type Grip = {
  onPointerDown: (event: PointerEvent<HTMLElement>) => void;
  onPointerMove: (event: PointerEvent<HTMLElement>) => void;
  onPointerUp: () => void;
  onKeyDown: (event: KeyboardEvent<HTMLElement>) => void;
};

const SNAP = 36;
const STEP = 24;
const LEAST_HEIGHT = 260;
const WAYS = new Map([
  ["ArrowLeft", { x: -STEP, y: 0 }],
  ["ArrowRight", { x: STEP, y: 0 }],
  ["ArrowUp", { x: 0, y: -STEP }],
  ["ArrowDown", { x: 0, y: STEP }],
]);

export function useBenchDrag(): Grip {
  const from = useRef<{ x: number; y: number } | null>(null);

  return {
    onPointerDown: (event) => {
      const { left, top } = boxOf(event.currentTarget);
      from.current = { x: event.clientX - left, y: event.clientY - top };
      event.currentTarget.setPointerCapture(event.pointerId);
    },
    onPointerMove: ({ clientX, clientY }) => {
      if (from.current) {
        moveTo(clientX - from.current.x, clientY - from.current.y);
      }
    },
    onPointerUp: () => {
      from.current = null;
      snap();
    },
    onKeyDown: (event) => {
      const way = WAYS.get(event.key);
      if (way) {
        event.preventDefault();
        const { left, top } = boxOf(event.currentTarget);
        moveTo(left + way.x, top + way.y);
        snap();
      }
    },
  };
}

function moveTo(x: number, y: number): void {
  const lowest = innerHeight - LEAST_HEIGHT;
  changeBench({ edge: null, x, y: Math.min(Math.max(y, EDGE_GAP), lowest) });
}

function snap(): void {
  const { x } = getBench();
  const right = innerWidth - widthOfBench(getBench());
  if (x < SNAP) {
    changeBench({ edge: "left" });
  } else if (x > right - SNAP) {
    changeBench({ edge: "right" });
  }
}

function boxOf(grip: HTMLElement): DOMRect {
  return (grip.closest(".bench") ?? grip).getBoundingClientRect();
}
