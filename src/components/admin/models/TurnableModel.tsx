import { useState } from "react";
import type { KeyboardEvent, PointerEvent, ReactNode } from "react";

import type { DraftModel } from "./draft-model.ts";
import type { Angles, ModelDrawer } from "./model-drawer.ts";
import { ModelPicture } from "./ModelPicture.tsx";

type TurnableModelProps = { name: string; drawer: ModelDrawer; model: DraftModel; quarterTurns: number };

const FIRST_LOOK: Angles = { around: 30, above: 20 };
const SIZE = { width: 800, height: 600 };
const DEGREES_PER_PIXEL = 0.6;
const DEGREES_PER_KEY = 15;
const FULL_TURN = 360;
const KEY_TURNS = new Map<string, Angles>([
  ["ArrowLeft", { around: -DEGREES_PER_KEY, above: 0 }],
  ["ArrowRight", { around: DEGREES_PER_KEY, above: 0 }],
  ["ArrowUp", { around: 0, above: DEGREES_PER_KEY }],
  ["ArrowDown", { around: 0, above: -DEGREES_PER_KEY }],
]);

export function TurnableModel({ name, drawer, model, quarterTurns }: TurnableModelProps): ReactNode {
  const [angles, setAngles] = useState(FIRST_LOOK);

  function turnBy(by: Angles): void {
    setAngles(({ around, above }) => ({
      around: (around + by.around + FULL_TURN) % FULL_TURN,
      above: Math.min(90, Math.max(-90, above + by.above)),
    }));
  }

  function followKey(event: KeyboardEvent): void {
    const by = KEY_TURNS.get(event.key);
    if (by) {
      event.preventDefault();
      turnBy(by);
    }
  }

  function followPointer({ buttons, movementX, movementY }: PointerEvent): void {
    if (buttons > 0) {
      turnBy({ around: -movementX * DEGREES_PER_PIXEL, above: movementY * DEGREES_PER_PIXEL });
    }
  }

  return (
    <div
      className="model-turnable"
      role="slider"
      tabIndex={0}
      aria-label={`Look at ${name} from all around`}
      aria-valuemin={0}
      aria-valuemax={FULL_TURN}
      aria-valuenow={Math.round(angles.around)}
      aria-valuetext={`${Math.round(angles.around)} degrees around, ${Math.round(angles.above)} degrees above`}
      onKeyDown={followKey}
      onPointerDown={({ currentTarget, pointerId }) => currentTarget.setPointerCapture(pointerId)}
      onPointerMove={followPointer}
    >
      <ModelPicture drawer={drawer} model={model} quarterTurns={quarterTurns} angles={angles} size={SIZE} />
    </div>
  );
}
