import type { ArrangedPiece, Arrangement } from "../lib/arrangement.ts";

export const sofa: ArrangedPiece = {
  id: "sofa",
  kind: "simple",
  type: "sofa",
  at: { x: -3.2, z: 3.6 },
  angle: Math.PI,
  placedBy: "person",
};

export const bookcase: ArrangedPiece = {
  id: "bookcase",
  kind: "product",
  productId: "burrow:bookshelf",
  optionId: "burrow:bookshelf:oak",
  title: "Triple bookshelf",
  size: { width: 2.31, depth: 0.42, height: 1.97 },
  at: { x: 5.7, z: 1.25 },
  angle: -Math.PI / 2,
  placedBy: "designer",
};

export const plant: ArrangedPiece = {
  id: "plant",
  kind: "simple",
  type: "plant",
  at: { x: -5.6, z: -3.8 },
  angle: 0.1,
  placedBy: "rules",
};

export const arrangement: Arrangement = { version: 1, pieces: [sofa, bookcase, plant] };

export function manyPlants(count: number): Arrangement {
  return { version: 1, pieces: Array.from({ length: count }, (_, index) => ({ ...plant, id: `plant ${index}` })) };
}
