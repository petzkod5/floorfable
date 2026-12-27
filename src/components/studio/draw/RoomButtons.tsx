import type { ReactNode } from "react";

import type { DrawnRoom } from "../../../lib/draw/sketch.ts";
import { boundsOf } from "../../../lib/plan/geometry.ts";
import type { Spot } from "../../../lib/plan/geometry.ts";
import { formatStep } from "../../../lib/plan/units.ts";
import type { Units } from "../../../lib/plan/units.ts";
import type { DrawingControl } from "./use-drawing.ts";

type ButtonsProps = { drawing: DrawingControl; room: DrawnRoom; id: string };
type Direction = { label: string; sign: string; way: Spot };

const STEP: Record<Units, number> = { m: 0.1, ft: 0.1016 };
const DIRECTIONS: Direction[] = [
  { label: "left", sign: "←", way: { x: -1, z: 0 } },
  { label: "up", sign: "↑", way: { x: 0, z: -1 } },
  { label: "down", sign: "↓", way: { x: 0, z: 1 } },
  { label: "right", sign: "→", way: { x: 1, z: 0 } },
];

export function MoveButtons({
  drawing: { floor, perform },
  id,
  units,
}: Pick<ButtonsProps, "drawing" | "id"> & { units: Units }): ReactNode {
  const step = STEP[units];
  function move({ label, way }: Direction): void {
    const by = { x: way.x * step, z: way.z * step };
    perform({ name: "move-room", input: { floor, room: id, by } }, `Moved it ${label}`);
  }
  return (
    <div className="draw-buttons" role="group" aria-label={`Move by ${formatStep(step, units)}`}>
      <span>Move</span>
      {DIRECTIONS.map((direction) => (
        <button
          key={direction.label}
          type="button"
          aria-label={`Move ${direction.label}`}
          onClick={() => move(direction)}
        >
          {direction.sign}
        </button>
      ))}
    </div>
  );
}

export function DivideButtons({ drawing: { floor, perform }, room, id }: ButtonsProps): ReactNode {
  const { left, right, top, bottom } = boundsOf(room.corners);
  const [x, z] = [(left + right) / 2, (top + bottom) / 2];
  function divide(from: Spot, to: Spot): void {
    perform({ name: "divide-room", input: { floor, room: id, from, to } }, `Divided ${room.name}`);
  }
  return (
    <div className="draw-buttons" role="group" aria-label="Divide in the middle">
      <span>Divide</span>
      <button type="button" onClick={() => divide({ x, z: top }, { x, z: bottom })}>
        Left and right
      </button>
      <button type="button" onClick={() => divide({ x: left, z }, { x: right, z })}>
        Top and bottom
      </button>
    </div>
  );
}

export function CopyAndRemove({ drawing, room, id }: ButtonsProps): ReactNode {
  const { floor, sketch, perform, choose } = drawing;
  function copy(): void {
    if (perform({ name: "copy-room", input: { floor, room: id } }, `Copied ${room.name}`)) {
      choose(sketch.rooms.length);
    }
  }
  function remove(): void {
    if (perform({ name: "remove-rooms", input: { floor, rooms: [id] } }, `Removed ${room.name}`)) {
      choose(null);
    }
  }
  return (
    <div className="draw-buttons">
      <button type="button" onClick={copy}>
        Copy this room
      </button>
      <button type="button" onClick={remove}>
        Remove this room
      </button>
    </div>
  );
}
