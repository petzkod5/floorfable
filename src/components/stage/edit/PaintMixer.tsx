import { useEffect, useEffectEvent, useRef } from "react";
import type { ReactNode } from "react";

import { FIRST_PAINT } from "../../../lib/paint-colors.ts";
import type { PaintColor } from "../../../lib/plan/paint/coats.ts";

type PaintMixerProps = { color: PaintColor; onTry?: (color: string) => void; onMix: (color: string) => void };

export function PaintMixer({ color, onTry, onMix }: PaintMixerProps): ReactNode {
  const input = useRef<HTMLInputElement>(null);
  const shown = color ?? FIRST_PAINT;
  const tryOut = useEffectEvent((tried: string) => onTry?.(tried));
  const mix = useEffectEvent(onMix);

  useEffect(() => {
    const mixer = input.current;
    const listeners = new AbortController();
    const { signal } = listeners;
    mixer?.addEventListener("input", () => tryOut(mixer.value), { signal });
    mixer?.addEventListener("change", () => mix(mixer.value), { signal });
    return () => listeners.abort();
  }, []);

  useEffect(() => {
    if (input.current) {
      input.current.value = shown;
    }
  }, [shown]);

  return (
    <label className="paint-mix">
      Mix your own
      <input ref={input} type="color" defaultValue={shown} />
    </label>
  );
}
