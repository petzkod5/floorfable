import type { Level } from "../../../lib/house/level.ts";
import { cornersOf, wallBox } from "../../../lib/plan/box.ts";
import type { Opening } from "../../../lib/plan/model.ts";
import { colorAt } from "../../../lib/plan/paint/coats.ts";
import type { Coat } from "../../../lib/plan/paint/coats.ts";
import { spotOnFace } from "../../../lib/plan/paint/stretches.ts";
import type { Stretch } from "../../../lib/plan/paint/stretches.ts";
import { findSurfaces } from "../../../lib/plan/paint/surfaces.ts";
import { solidStretches } from "../../../lib/plan/walls.ts";
import { pathAround } from "../../stage/plan/shapes.ts";
import { fillPath } from "./pen.ts";
import type { Pen } from "./pen.ts";

const WALL = "#3a3f47";
const PAINT_WIDTH = 0.12;
const OPENINGS: Record<Opening["kind"], string | null> = {
  window: "#5aa9e6",
  door: "#5bb381",
  passage: null,
};

export function drawWalls(pen: Pen, { plan, placed, shift, storey }: Level, paint: Coat[]): void {
  const { walls } = placed;
  const solid = walls.flatMap((wall) => solidStretches(wall).map((stretch) => cornersOf(wallBox(wall, stretch))));
  fillPath(pen, pathAround(solid), { fill: WALL });
  for (const [kind, color] of Object.entries(OPENINGS)) {
    const boxes = walls.flatMap((wall) =>
      wall.openings.filter((opening) => opening.kind === kind).map((opening) => cornersOf(wallBox(wall, opening))),
    );
    fillPath(pen, pathAround(boxes), color === null ? {} : { fill: color });
  }
  pen.save();
  pen.translate(shift.x, shift.z);
  for (const { at, stretches } of findSurfaces(plan)) {
    const color = colorAt(paint, { ...at, storey });
    if (color !== null) {
      fillPath(pen, linesAlong(stretches), { edge: color, width: PAINT_WIDTH });
    }
  }
  pen.restore();
}

function linesAlong(stretches: Stretch[]): string {
  return stretches
    .map((stretch) => {
      const start = spotOnFace(stretch, stretch.from);
      const end = spotOnFace(stretch, stretch.to);
      return `M${start.x} ${start.z}L${end.x} ${end.z}`;
    })
    .join("");
}
