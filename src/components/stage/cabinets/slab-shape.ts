import { BufferAttribute, BufferGeometry, ShapeUtils, Vector2 } from "three";

import { itemAt } from "../../../lib/item-at.ts";
import type { CountertopEdge } from "../../../lib/plan/furniture/cabinets.ts";
import { COUNTERTOP } from "../../../lib/plan/furniture/countertops.ts";
import { distance } from "../../../lib/plan/geometry.ts";
import type { Spot } from "../../../lib/plan/geometry.ts";
import type { Triple } from "../products/part-shapes.ts";

export type SlabEdge = { start: Spot; isFree: boolean };
export type SlabPart = { edges: number[]; face: (number | "across")[] };
type Slab = { edges: SlabEdge[]; bottom: number; edge: CountertopEdge; openings?: Spot[][] };
type Level = { inset: number; rise: number; tilt: number };
type Ring = { corners: Spot[]; height: number; openings: Spot[][] };
type Vertex = { place: Triple; normal: Triple };

const ROUND_STEPS = 5;
const QUARTER_TURN = Math.PI / 2;
const UP: Triple = [0, 1, 0];
const DOWN: Triple = [0, -1, 0];

export function slabShape({ edges, bottom, edge, openings = [] }: Slab, part: SlabPart): BufferGeometry {
  const steps = profileOf(edge);
  const ringAt = ({ inset, rise }: Level): Ring => ({
    corners: insetBy(edges, inset),
    height: bottom + rise,
    openings,
  });
  const sides = part.edges.flatMap((index) =>
    steps.flatMap(([lower, upper]) => sideOf({ edges, index }, [lower, upper], [ringAt(lower), ringAt(upper)])),
  );
  const top = faceOf(ringAt(itemAt(itemAt(steps, -1), 1)), part.face, UP);
  const under = faceOf(ringAt(itemAt(itemAt(steps, 0), 0)), part.face, DOWN).toReversed();
  return toShape([...sides, ...top, ...under]);
}

function profileOf(edge: CountertopEdge): [Level, Level][] {
  const { thickness, rounding, chamfer } = COUNTERTOP;
  const cut = { square: 0, rounded: rounding, chamfered: chamfer }[edge];
  const foot = { inset: 0, rise: 0, tilt: 0 };
  const shoulder = { inset: 0, rise: thickness - cut, tilt: 0 };
  if (edge === "square") {
    return [[foot, shoulder]];
  }
  if (edge === "chamfered") {
    const tilt = QUARTER_TURN / 2;
    return [
      [foot, shoulder],
      [
        { ...shoulder, tilt },
        { inset: cut, rise: thickness, tilt },
      ],
    ];
  }
  const onCurve = (step: number): Level => {
    const tilt = (step / ROUND_STEPS) * QUARTER_TURN;
    return { inset: cut * (1 - Math.cos(tilt)), rise: shoulder.rise + cut * Math.sin(tilt), tilt };
  };
  return [
    [foot, shoulder],
    ...Array.from({ length: ROUND_STEPS }, (_, step): [Level, Level] => [onCurve(step), onCurve(step + 1)]),
  ];
}

function insetBy(edges: SlabEdge[], inset: number): Spot[] {
  const moves = edges.map(({ isFree }, index) => {
    const outward = outwardFrom(edges, index);
    const reach = isFree ? inset : 0;
    return { x: -outward.x * reach, z: -outward.z * reach };
  });
  return edges.map(({ start }, index) => {
    const [before, after] = [itemAt(moves, index - 1), itemAt(moves, index)];
    return { x: start.x + before.x + after.x, z: start.z + before.z + after.z };
  });
}

function outwardFrom(edges: SlabEdge[], index: number): Spot {
  const { start } = itemAt(edges, index);
  const { start: end } = itemAt(edges, (index + 1) % edges.length);
  const length = distance(start, end);
  return { x: (end.z - start.z) / length, z: (start.x - end.x) / length };
}

function sideOf(
  { edges, index }: { edges: SlabEdge[]; index: number },
  levels: [Level, Level],
  rings: [Ring, Ring],
): Vertex[] {
  const outward = outwardFrom(edges, index);
  const { isFree } = itemAt(edges, index);
  const vertexOn = (which: 0 | 1, corner: number): Vertex => {
    const tilt = isFree ? levels[which].tilt : 0;
    const flat = Math.cos(tilt);
    return {
      place: placeOn(rings[which], itemAt(rings[which].corners, corner % edges.length)),
      normal: [outward.x * flat, Math.sin(tilt), outward.z * flat],
    };
  };
  const [start, end] = [vertexOn(0, index), vertexOn(0, index + 1)];
  const [startAbove, endAbove] = [vertexOn(1, index), vertexOn(1, index + 1)];
  return [end, start, startAbove, end, startAbove, endAbove];
}

function faceOf(ring: Ring, face: SlabPart["face"], normal: Triple): Vertex[] {
  const outline = face.map((corner) => cornerOf(ring, corner));
  if (ring.openings.length > 0) {
    return aroundOpenings(ring, outline, normal);
  }
  const [first, ...rest] = outline.map((corner) => ({ place: placeOn(ring, corner), normal }));
  return first ? rest.slice(1).flatMap((next, index) => [first, next, itemAt(rest, index)]) : [];
}

function aroundOpenings(ring: Ring, outline: Spot[], normal: Triple): Vertex[] {
  const loops = [outline, ...ring.openings].map((loop) => loop.map(({ x, z }) => new Vector2(x, -z)));
  const [contour = [], ...holes] = loops;
  const spots = loops.flat();
  return ShapeUtils.triangulateShape(contour, holes).flatMap((triangle) => {
    const corners = triangle.map((index) => itemAt(spots, index));
    const upward = ShapeUtils.area(corners) > 0 ? corners : corners.toReversed();
    return upward.map(({ x, y }) => ({ place: placeOn(ring, { x, z: -y }), normal }));
  });
}

function cornerOf({ corners }: Ring, corner: SlabPart["face"][number]): Spot {
  return corner === "across" ? { x: itemAt(corners, 0).x, z: itemAt(corners, 3).z } : itemAt(corners, corner);
}

function placeOn({ height }: Ring, { x, z }: Spot): Triple {
  return [x, height, z];
}

function toShape(vertices: Vertex[]): BufferGeometry {
  const attributeOf = (read: (vertex: Vertex) => Triple): BufferAttribute =>
    new BufferAttribute(new Float32Array(vertices.flatMap((vertex) => read(vertex))), 3);
  return new BufferGeometry()
    .setAttribute(
      "position",
      attributeOf(({ place }) => place),
    )
    .setAttribute(
      "normal",
      attributeOf(({ normal }) => normal),
    );
}
