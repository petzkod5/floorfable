import type { BufferGeometry } from "three";

import { depthOfNeighbors, isCorner } from "../../../lib/plan/furniture/cabinets.ts";
import type { Countertop } from "../../../lib/plan/furniture/cabinets.ts";
import type { CountertopSide, Filler } from "../../../lib/plan/furniture/catalog.ts";
import { COUNTERTOP } from "../../../lib/plan/furniture/countertops.ts";
import { fillerOutline } from "../../../lib/plan/furniture/filler-outline.ts";
import type { Spot } from "../../../lib/plan/geometry.ts";
import type { Layer } from "../products/product-model.ts";
import { basinOpenings } from "./basin-outline.ts";
import { hollowShape } from "./hollow-shape.ts";
import { slabShape } from "./slab-shape.ts";
import type { SlabEdge, SlabPart } from "./slab-shape.ts";
import type { Cabinet } from "./surfaces.ts";

type Straight = Pick<Cabinet, "size" | "coveredSides">;
type Outline = { edges: SlabEdge[]; alongRow: SlabPart; aroundCorner: SlabPart | null; openings?: Spot[][] };

const [BACK, FRONT] = [0, 2];

export function countertopLayers(cabinet: Cabinet, countertop: Countertop): Layer[] {
  if (isCorner(cabinet.type)) {
    return layersOf(cornerOutline(cabinet), cabinet.size.height, countertop);
  }
  const openings = basinOpenings(cabinet);
  return [...straightTop(cabinet, countertop, openings), sidesOf(openings, cabinet.size.height, countertop)];
}

export function straightTop(below: Straight, countertop: Countertop, openings: Spot[][] = []): Layer[] {
  return layersOf({ ...straightOutline(below), openings }, below.size.height, countertop);
}

function sidesOf(openings: Spot[][], bottom: number, { material, color }: Countertop): Layer {
  const parts = openings.map((outline) =>
    hollowShape([
      { outline, height: bottom + COUNTERTOP.thickness },
      { outline, height: bottom },
    ]),
  );
  return { color, finish: material, grain: "x", parts };
}

function layersOf(
  { edges, alongRow, aroundCorner, openings = [] }: Outline,
  bottom: number,
  { material, color, edge }: Countertop,
): Layer[] {
  const partOf = (part: SlabPart): BufferGeometry => slabShape({ edges, bottom, edge, openings }, part);
  return [
    { color, finish: material, grain: "x", parts: [partOf(alongRow)] },
    { color, finish: material, grain: "z", parts: aroundCorner ? [partOf(aroundCorner)] : [] },
  ];
}

export function fillerTop(cabinet: Cabinet, filler: Filler, { material, color, edge }: Countertop): Layer {
  const isTurned = isCorner(cabinet.type) && filler.side === "left";
  const isBackFree = !cabinet.coveredSides.includes(isTurned ? "left" : "back");
  const edges = fillerOutline(cabinet, filler, COUNTERTOP.overhang).map((start, index) => ({
    start,
    isFree: index === FRONT || (index === BACK && isBackFree),
  }));
  const top = slabShape({ edges, bottom: cabinet.size.height, edge }, { edges: [0, 1, 2, 3], face: [0, 1, 2, 3] });
  return { color, finish: material, grain: isTurned ? "z" : "x", parts: [top] };
}

function straightOutline({ size: { width, depth }, coveredSides }: Straight): Outline {
  const [side, back, front] = [width / 2, -depth / 2, depth / 2 + COUNTERTOP.overhang];
  const corners: [Spot, CountertopSide][] = [
    [{ x: -side, z: back }, "back"],
    [{ x: side, z: back }, "right"],
    [{ x: side, z: front }, "front"],
    [{ x: -side, z: front }, "left"],
  ];
  return {
    edges: corners.map(([start, name]) => ({ start, isFree: !coveredSides.includes(name) })),
    alongRow: { edges: [0, 1, 2, 3], face: [0, 1, 2, 3] },
    aroundCorner: null,
  };
}

function cornerOutline({ type, size: { width }, coveredSides }: Cabinet): Outline {
  const end = width / 2;
  const inner = depthOfNeighbors(type) + COUNTERTOP.overhang - end;
  const corners: [Spot, CountertopSide | null][] = [
    [{ x: -end, z: -end }, "back"],
    [{ x: end, z: -end }, "right"],
    [{ x: end, z: inner }, null],
    [{ x: inner, z: inner }, null],
    [{ x: inner, z: end }, "front"],
    [{ x: -end, z: end }, "left"],
  ];
  return {
    edges: corners.map(([start, name]) => ({ start, isFree: name === null || !coveredSides.includes(name) })),
    alongRow: { edges: [0, 1, 2], face: [0, 1, 2, 3, "across"] },
    aroundCorner: { edges: [3, 4, 5], face: ["across", 3, 4, 5] },
  };
}
