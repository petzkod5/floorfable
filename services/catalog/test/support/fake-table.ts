import type { Mesh, Triangle } from "../../src/modeller/mesh/mesh.ts";
import type { Vector } from "../../src/modeller/mesh/vector.ts";

type Outline = readonly Pick<Vector, "x" | "z">[];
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

export function makeTable(top: Outline = BOWED_SQUARE): Mesh {
  return joinParts([{ outline: top, ...TOP }, ...BLADES]);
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

function joinParts(parts: readonly Part[]): Mesh {
  const meshes = parts.map((part) => makePart(part));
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
  const count = outline.length;
  const vertices = [from, to].flatMap((y) =>
    outline.map(({ x, z }) => ({ point: { x, y, z }, normal: { x: 0, y: 1, z: 0 }, onTexture: { x: 0.75, y: 0.5 } })),
  );
  const triangles = outline.flatMap((_, corner): Triangle[] => {
    const next = (corner + 1) % count;
    return [
      [corner, next, corner + count],
      [next, next + count, corner + count],
      [0, next, corner],
      [count, corner + count, next + count],
    ];
  });
  return { vertices, triangles: triangles.filter((corners) => new Set(corners).size === 3) };
}
