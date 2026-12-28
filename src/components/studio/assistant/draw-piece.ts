import type { ArrangedPiece } from "../../../lib/arrangement.ts";
import { cornersOf, facing, footprint } from "../../../lib/plan/box.ts";
import type { ShownPiece } from "../../../lib/plan/furniture/catalog.ts";
import { nameOf } from "../../../lib/plan/furniture/describe-arranging.ts";
import type { Units } from "../../../lib/plan/units.ts";
import { pathAround } from "../../stage/plan/shapes.ts";
import { fillPath, writeAt } from "./pen.ts";
import type { Pen } from "./pen.ts";

const INK = "#23262b";
const PIECE = "#ffffff";
const FRONT = 0.06;
const LONGEST_NAME = 22;
const DASH = [0.07, 0.05];

type Named = { piece: ArrangedPiece; shown: ShownPiece; units: Units };

export function drawPiece(pen: Pen, { piece, shown, units }: Named): void {
  const { at, angle, width, depth } = shown;
  const forward = facing(angle);
  const reach = depth / 2 - FRONT / 2;
  const front = { at: { x: at.x + forward.x * reach, z: at.z + forward.z * reach }, angle, width, depth: FRONT };
  fillPath(
    pen,
    pathAround([cornersOf(footprint(shown))]),
    shown.bottom > 0 ? { edge: INK, dash: DASH } : { fill: PIECE, edge: INK },
  );
  fillPath(pen, pathAround([cornersOf(footprint(front))]), { fill: INK });
  writeAt(pen, nameOf(piece, units).slice(0, LONGEST_NAME), at, { size: 0.16, color: INK });
}
