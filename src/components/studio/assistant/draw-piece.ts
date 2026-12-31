import type { ArrangedPiece } from "../../../lib/arrangement.ts";
import { cornersOf, facing, footprint } from "../../../lib/plan/box.ts";
import { cornerFront, isCorner } from "../../../lib/plan/furniture/cabinets.ts";
import type { ShownPiece } from "../../../lib/plan/furniture/catalog.ts";
import { nameOf } from "../../../lib/plan/furniture/describe-arranging.ts";
import { away } from "../../../lib/plan/path.ts";
import type { Units } from "../../../lib/plan/units.ts";
import { pathAlong, pathAround } from "../../stage/plan/shapes.ts";
import { fillPath, writeAt } from "./pen.ts";
import type { Pen } from "./pen.ts";

const INK = "#23262b";
const PIECE = "#ffffff";
const FRONT = 0.06;
const LONGEST_NAME = 22;
const DASH = [0.07, 0.05];

type Named = { piece: ArrangedPiece; shown: ShownPiece; units: Units };

export function drawPiece(pen: Pen, { piece, shown, units }: Named): void {
  fillPath(
    pen,
    pathAround([cornersOf(footprint(shown))]),
    shown.bottom > 0 ? { edge: INK, dash: DASH } : { fill: PIECE, edge: INK },
  );
  drawFront(pen, shown);
  writeAt(pen, nameOf(piece, units).slice(0, LONGEST_NAME), shown.at, { size: 0.16, color: INK });
}

function drawFront(pen: Pen, shown: ShownPiece): void {
  const { at, angle, width, depth } = shown;
  const forward = facing(angle);
  if (shown.type === "cabinet" && isCorner(shown.cabinet)) {
    const { along } = footprint(shown);
    const front = cornerFront(shown.cabinet, width).map(({ x, z }) => away(away(at, along, x), forward, z));
    fillPath(pen, pathAlong(front), { edge: INK, width: FRONT });
    return;
  }
  const front = { at: away(at, forward, depth / 2 - FRONT / 2), angle, width, depth: FRONT };
  fillPath(pen, pathAround([cornersOf(footprint(front))]), { fill: INK });
}
