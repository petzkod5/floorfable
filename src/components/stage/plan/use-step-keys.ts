import { useEffect, useEffectEvent } from "react";

import type { Spot } from "../../../lib/plan/geometry.ts";
import { hasModifier, isInFormControl } from "../../keys.ts";

type StepKeys = { onStep: (by: Spot, isRepeat: boolean) => void; onPause: () => void; onOther: () => void };

export const STEP = 0.1;
const STEPS = new Map<string, Spot>([
  ["ArrowUp", { x: 0, z: -STEP }],
  ["ArrowDown", { x: 0, z: STEP }],
  ["ArrowLeft", { x: -STEP, z: 0 }],
  ["ArrowRight", { x: STEP, z: 0 }],
]);

export function useStepKeys(isActive: boolean, { onStep, onPause, onOther }: StepKeys): void {
  const press = useEffectEvent((event: KeyboardEvent) => {
    const by = STEPS.get(event.key);
    if (!by || hasModifier(event) || isInFormControl(event)) {
      onOther();
      return;
    }
    event.preventDefault();
    onStep(by, event.repeat);
  });
  const release = useEffectEvent(({ key }: KeyboardEvent) => {
    if (STEPS.has(key)) {
      onPause();
    }
  });
  const interrupt = useEffectEvent(onOther);

  useEffect(() => {
    if (!isActive) {
      return;
    }
    const listeners = new AbortController();
    const { signal } = listeners;
    globalThis.addEventListener("keydown", (event) => press(event), { signal, capture: true });
    globalThis.addEventListener("keyup", (event) => release(event), { signal });
    globalThis.addEventListener("pointerdown", () => interrupt(), { signal, capture: true });
    globalThis.addEventListener("blur", () => interrupt(), { signal });
    return () => listeners.abort();
  }, [isActive]);
}
