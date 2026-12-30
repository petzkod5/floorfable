import { isSameFinish } from "../plan/flooring/flooring.ts";
import type { Finish, FloorArea } from "../plan/flooring/flooring.ts";
import type { Spot } from "../plan/geometry.ts";
import { convexParts, cutOut, takeOut } from "./cut.ts";
import type { FloorPiece } from "./floor-pieces.ts";
import { joinSeams } from "./join-seams.ts";
import { hasFloorToLay } from "./level.ts";

type Laying = { holes: Spot[][]; wells: Spot[][]; finishes: (Finish | null)[]; areas: FloorArea[] };
type Shape = { finish: Finish | null; outlines: Spot[][] };
export type LaidShape = Pick<FloorPiece, "name" | "kind"> & Shape & { part: number };

export function layFloors(pieces: FloorPiece[], { holes, wells, finishes, areas }: Laying): LaidShape[] {
  const laid = pieces.map((piece) => {
    const outlines = piece.outlines.flatMap((outline) => cutOut(outline, holes));
    const base = { finish: finishes[piece.room] ?? null, outlines };
    return { piece, shapes: hasFloorToLay(piece) ? layAreas(base, areas, wells) : [base] };
  });
  const cornersOfAreas = laid
    .filter(({ shapes }) => shapes.length > 1)
    .flatMap(({ shapes }) => shapes.flatMap(({ outlines }) => outlines.flat()));
  return laid.flatMap(({ piece: { name, kind }, shapes }) =>
    shapes
      .map(({ finish, outlines }, part) => ({
        name,
        kind,
        finish,
        part,
        outlines: joinSeams(outlines, cornersOfAreas),
      }))
      .filter(({ outlines }) => outlines.length > 0),
  );
}

function layAreas(base: Shape, areas: FloorArea[], wells: Spot[][]): Shape[] {
  const { left, inWells } = setWellsAside(base.outlines, areas.length === 0 ? [] : wells);
  let shapes = [{ ...base, outlines: left }];
  for (const { corners, material, color } of areas) {
    shapes = layOver(shapes, corners, { material, color });
  }
  return shapes.map((shape, part) => (part === 0 ? { ...shape, outlines: [...shape.outlines, ...inWells] } : shape));
}

function setWellsAside(outlines: Spot[][], wells: Spot[][]): Record<"left" | "inWells", Spot[][]> {
  let left = outlines;
  const inWells: Spot[][] = [];
  for (const well of wells) {
    const { inside, outside } = takeOut(
      left.flatMap((outline) => convexParts(outline)),
      well,
    );
    left = inside.length > 0 ? outside : left;
    inWells.push(...inside);
  }
  return { left, inWells };
}

function layOver(shapes: Shape[], corners: Spot[], finish: Finish): Shape[] {
  const covered: Spot[][] = [];
  const left = shapes.map((shape) => {
    if (isSameFinish(shape.finish, finish)) {
      return shape;
    }
    const { inside, outside } = takeOut(
      shape.outlines.flatMap((outline) => convexParts(outline)),
      corners,
    );
    covered.push(...inside);
    return inside.length > 0 ? { ...shape, outlines: outside } : shape;
  });
  if (covered.length === 0) {
    return shapes;
  }
  return left.some((shape) => isSameFinish(shape.finish, finish))
    ? left.map((shape) =>
        isSameFinish(shape.finish, finish) ? { finish, outlines: [...shape.outlines, ...covered] } : shape,
      )
    : [...left, { finish, outlines: covered }];
}
