import { CylinderGeometry, LatheGeometry, RingGeometry, Vector2 } from "three";
import type { BufferGeometry } from "three";

import { finishPart } from "./part-shapes.ts";
import type { Triple } from "./part-shapes.ts";

const SIDES = 48;
const RIM_STEPS = 4;

export function drum([width, height, depth]: Triple, at: Triple, rim = 0): BufferGeometry {
  const shape =
    rim > 0
      ? new LatheGeometry(softProfile(rim / Math.min(width, depth), rim / height), SIDES)
      : new CylinderGeometry(0.5, 0.5, 1, SIDES).translate(0, 0.5, 0);
  return finishPart(shape.scale(width, height, depth), at);
}

export function ring([width, height, depth]: Triple, inside: number): BufferGeometry[] {
  const wall = new CylinderGeometry(0.5, 0.5, 1, SIDES, 1, true).translate(0, 0.5, 0);
  const face = new RingGeometry(inside / 2, 0.5, SIDES).rotateX(-Math.PI / 2).translate(0, 1, 0);
  return [wall, face].map((shape) => finishPart(shape.scale(width, height, depth)));
}

function softProfile(across: number, up: number): Vector2[] {
  const quarter = Array.from({ length: RIM_STEPS + 1 }, (_, step) => (step / RIM_STEPS) * (Math.PI / 2));
  const spot = (angle: number, isOver: boolean): Vector2 => {
    const rise = up - Math.cos(angle) * up;
    return new Vector2(0.5 - across + Math.sin(angle) * across, isOver ? 1 - rise : rise);
  };
  return [
    new Vector2(0, 0),
    ...quarter.map((angle) => spot(angle, false)),
    ...quarter.toReversed().map((angle) => spot(angle, true)),
    new Vector2(0, 1),
  ];
}
