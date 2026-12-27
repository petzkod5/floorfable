import type { ReactNode } from "react";

import type { DrawnOpening } from "../../../lib/draw/sketch.ts";
import { lengthOf } from "../../../lib/draw/spans.ts";
import { middleOf } from "../../../lib/plan/geometry.ts";
import type { DrawingControl } from "./use-drawing.ts";

export function FrontDoorButton({ drawing, door }: { drawing: DrawingControl; door: DrawnOpening }): ReactNode {
  const { floor, home, openings } = drawing;
  if (floor !== home.house.ground.storey) {
    return null;
  }
  const at = middleOf(door);
  const isChosen = door.isFront === true && door === openings.front;
  const input = isChosen ? { floor } : { floor, at };
  return (
    <button
      type="button"
      onClick={() => {
        openings.change({ name: "choose-front-door", input }, { ...door, at, width: lengthOf(door) });
      }}
    >
      {isChosen ? "Let Floorfable pick the front door" : "Make this the front door"}
    </button>
  );
}
