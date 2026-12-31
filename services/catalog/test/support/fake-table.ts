import type { Mesh, Triangle } from "../../src/modeller/mesh/mesh.ts";
import type { Vector } from "../../src/modeller/mesh/vector.ts";

type Outline = readonly Pick<Vector, "x" | "z">[];
type Ring = { outline: Outline; y: number };
type Part = { outline: Outline; from: number; to: number };

export const TABLE: Vector = { x: 1.016, y: 0.737, z: 1.016 };

const HALF = TABLE.x / 2;
const CORNER = 0.88;
const TOP = { from: 0.7, to: TABLE.y };
const STEPS = [-1, -0.75, -0.5, -0.25, 0, 0.25, 0.5, 0.75];
const LEG: Outline = [
  { x: 0.35, z: -0.02 },
  { x: 0.5, z: -0.02 },
  { x: 0.5, z: 0.02 },
  { x: 0.35, z: 0.02 },
];
const BLADES = [45, 135, 225, 315].map((angle) => ({ outline: turnOutline(LEG, angle), from: 0, to: TOP.from }));

export const BOWED_SQUARE: Outline = [0, 90, 180, 270].flatMap((angle) =>
  turnOutline(
    STEPS.map((step) => ({ x: HALF * CORNER * step, z: HALF * (1 - (1 - CORNER) * step ** 2) })),
    angle,
  ),
);

export const CUT_CORNERS: Outline = [0, 90, 180, 270].flatMap((angle) =>
  turnOutline(
    [-0.5, 0.5].map((step) => ({ x: HALF * step, z: HALF })),
    angle,
  ),
);

export function makeTable(top: Outline = BOWED_SQUARE, others: readonly Part[] = []): Mesh {
  return joinParts([{ outline: top, ...TOP }, ...BLADES, ...others]);
}

export function makeTableGrownIntoVase(): Mesh {
  const vase = shrink(BOWED_SQUARE, 0.15);
  const rings = [
    { outline: BOWED_SQUARE, y: TOP.from },
    { outline: BOWED_SQUARE, y: TOP.to },
    { outline: vase, y: TOP.to },
    { outline: vase, y: TOP.to + 0.3 },
  ];
  return joinMeshes([makeRings(rings), ...BLADES.map((part) => makePart(part))]);
}

export function standOnTop(width: number, height: number, x = 0): Part {
  const outline = shrink(BOWED_SQUARE, width).map((corner) => ({ ...corner, x: corner.x + x }));
  return { outline, from: TOP.to, to: TOP.to + height };
}

export function makeChair(): Mesh {
  const back = BOWED_SQUARE.filter(({ z }) => z < -HALF * 0.7);
  return joinParts([
    { outline: BOWED_SQUARE, from: 0.3, to: 0.4 },
    { outline: back, from: 0.4, to: TABLE.y },
    ...BLADES,
  ]);
}

export function regularOutline(corners: number): Outline {
  return Array.from({ length: corners }, (_, corner) =>
    turnOutline([{ x: HALF, z: 0 }], (corner * 360) / corners),
  ).flat();
}

function turnOutline(outline: Outline, angle: number): Outline {
  const [cos, sin] = [Math.cos((angle * Math.PI) / 180), Math.sin((angle * Math.PI) / 180)];
  return outline.map(({ x, z }) => ({ x: x * cos + z * sin, z: z * cos - x * sin }));
}

function shrink(outline: Outline, factor: number): Outline {
  return outline.map(({ x, z }) => ({ x: x * factor, z: z * factor }));
}

function joinParts(parts: readonly Part[]): Mesh {
  return joinMeshes(parts.map((part) => makePart(part)));
}

function joinMeshes(meshes: readonly Mesh[]): Mesh {
  const starts = meshes.map((_, index) => meshes.slice(0, index).flatMap(({ vertices }) => vertices).length);
  return {
    vertices: meshes.flatMap(({ vertices }) => vertices),
    triangles: meshes.flatMap(({ triangles }, index) => {
      const start = starts[index] ?? 0;
      return triangles.map(([first, second, third]): Triangle => [first + start, second + start, third + start]);
    }),
  };
}

function makePart({ outline, from, to }: Part): Mesh {
  return makeRings([
    { outline, y: from },
    { outline, y: to },
  ]);
}

function makeRings(rings: readonly Ring[]): Mesh {
  const count = rings[0]?.outline.length ?? 0;
  const last = (rings.length - 1) * count;
  const vertices = rings.flatMap(({ outline, y }) =>
    outline.map(({ x, z }) => ({ point: { x, y, z }, normal: { x: 0, y: 1, z: 0 }, onTexture: { x: 0.75, y: 0.5 } })),
  );
  const triangles = Array.from({ length: last }, (_, corner): Triangle[] => {
    const next = corner - (corner % count) + ((corner + 1) % count);
    return [
      [corner, next, corner + count],
      [next, next + count, corner + count],
    ];
  });
  const ends = Array.from({ length: count - 2 }, (_, corner): Triangle[] => [
    [0, corner + 2, corner + 1],
    [last, last + corner + 1, last + corner + 2],
  ]);
  return { vertices, triangles: [...triangles, ...ends].flat() };
}
