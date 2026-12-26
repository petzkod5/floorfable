import { useLayoutEffect, useRef, useState } from "react";
import type { RefObject } from "react";

import { clamp } from "../../../lib/plan/geometry.ts";

type Middle = { across: number; down: number };
type Zoom = {
  frame: RefObject<HTMLDivElement | null>;
  zoom: number;
  isSmallest: boolean;
  isLargest: boolean;
  zoomIn: () => void;
  zoomOut: () => void;
};

const STEP = 1.5;
const LARGEST = 10;
const LARGEST_AT_FIRST = 4;
const HEADER = 60;

export function useZoom(aspect: number): Zoom {
  const frame = useRef<HTMLDivElement>(null);
  const middle = useRef<Middle | null>({ across: 0.5, down: 0.5 });
  const [zoom, setZoom] = useState(() => zoomToFill(aspect));

  useLayoutEffect(() => {
    if (frame.current && middle.current) {
      showMiddle(frame.current, middle.current);
      middle.current = null;
    }
  });

  function zoomBy(factor: number): void {
    middle.current = frame.current && middleOf(frame.current);
    setZoom(clamp(zoom * factor, 1, LARGEST));
  }

  return {
    frame,
    zoom,
    isSmallest: zoom === 1,
    isLargest: zoom === LARGEST,
    zoomIn: () => zoomBy(STEP),
    zoomOut: () => zoomBy(1 / STEP),
  };
}

function showMiddle(box: Element, { across, down }: Middle): void {
  box.scrollTo(across * box.scrollWidth - box.clientWidth / 2, down * box.scrollHeight - box.clientHeight / 2);
}

function zoomToFill(aspect: number): number {
  const shape = innerWidth / (innerHeight - HEADER) / aspect;
  return clamp(Math.max(shape, 1 / shape), 1, LARGEST_AT_FIRST);
}

function middleOf({ scrollLeft, scrollTop, clientWidth, clientHeight, scrollWidth, scrollHeight }: Element): Middle {
  return {
    across: (scrollLeft + clientWidth / 2) / scrollWidth,
    down: (scrollTop + clientHeight / 2) / scrollHeight,
  };
}
