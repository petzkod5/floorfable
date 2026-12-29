import { useState } from "react";
import type { KeyboardEvent, PointerEvent, ReactNode } from "react";
import { Vector2 } from "three";

import type { DraftModel } from "./draft-model.ts";
import type { Brush } from "./GlassTools.tsx";
import type { Angles, ModelDrawer } from "./model-drawer.ts";
import { ModelPicture } from "./ModelPicture.tsx";
import type { LetteredDraft } from "./use-draft-marks.ts";

type TurnableModelProps = { lettered: LetteredDraft; drawer: ModelDrawer; model: DraftModel; brush: Brush | null };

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

function placeOf({ currentTarget, clientX, clientY }: PointerEvent): Vector2 {
  const { left, top, width, height } = currentTarget.getBoundingClientRect();
  return new Vector2(((clientX - left) / width) * 2 - 1, 1 - ((clientY - top) / height) * 2);
}

export function TurnableModel({ lettered, drawer, model, brush }: TurnableModelProps): ReactNode {
  const { letter, quarterTurns, glass, onPaint } = lettered;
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

  function paint({ paintable }: DraftModel, { isGlass, reach }: Brush, at: Vector2): void {
    const ray = drawer.rayTo(model, { quarterTurns, angles, at, aspect: SIZE.width / SIZE.height });
    const touched = paintable?.touchedBy(ray, reach) ?? [];
    if (paintable && touched.length > 0) {
      onPaint({ touched, isGlass, triangles: paintable.triangles });
    }
  }

  function followPointer(event: PointerEvent): void {
    const { buttons, movementX, movementY } = event;
    if (buttons > 0 && brush) {
      paint(model, brush, placeOf(event));
    } else if (buttons > 0) {
      turnBy({ around: -movementX * DEGREES_PER_PIXEL, above: movementY * DEGREES_PER_PIXEL });
    }
  }

  return (
    <div
      className={brush ? "model-turnable is-painted" : "model-turnable"}
      role="slider"
      tabIndex={0}
      aria-label={`Look at model ${letter} from all around`}
      aria-valuemin={0}
      aria-valuemax={FULL_TURN}
      aria-valuenow={Math.round(angles.around)}
      aria-valuetext={`${Math.round(angles.around)} degrees around, ${Math.round(angles.above)} degrees above`}
      onKeyDown={followKey}
      onPointerDown={(event) => {
        event.currentTarget.setPointerCapture(event.pointerId);
        followPointer(event);
      }}
      onPointerMove={followPointer}
    >
      <ModelPicture
        drawer={drawer}
        model={model}
        quarterTurns={quarterTurns}
        glass={glass}
        angles={angles}
        size={SIZE}
      />
    </div>
  );
}
