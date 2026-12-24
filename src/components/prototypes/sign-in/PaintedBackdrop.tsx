import { useEffect, useRef } from "react";
import type { ReactNode } from "react";

import { playPainting, showPainting } from "./playback.ts";
import type { Painting } from "./playback.ts";
import { usePrefersStill } from "./use-prefers-still.ts";

import styles from "./painted-backdrop.module.css";

type PaintedBackdropProps = { painting: Painting; isPaused: boolean };

export function PaintedBackdrop({ painting, isPaused }: PaintedBackdropProps): ReactNode {
  const canvas = useRef<HTMLCanvasElement>(null);
  const clock = useRef({ seconds: 0 });
  const prefersStill = usePrefersStill();

  useEffect(() => {
    const context = canvas.current?.getContext("2d");
    if (!context) {
      return;
    }
    if (prefersStill) {
      return showPainting(context, painting, painting.stillAt);
    }
    return isPaused
      ? showPainting(context, painting, clock.current.seconds)
      : playPainting(context, painting, clock.current);
  }, [painting, isPaused, prefersStill]);

  return <canvas ref={canvas} className={styles["backdrop"]} aria-hidden="true" />;
}
