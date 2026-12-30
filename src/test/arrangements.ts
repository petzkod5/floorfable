import type { ArrangedPiece, Arrangement, CabinetPiece } from "../lib/arrangement.ts";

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

const plant: ArrangedPiece = {
  id: "plant",
  kind: "simple",
  type: "plant",
  at: { x: -5.6, z: -3.8 },
  angle: 0.1,
  placedBy: "rules",
};

export const cabinet: CabinetPiece = {
  id: "cabinet",
  kind: "cabinet",
  type: "drawer-base",
  size: { width: 0.6096, depth: 0.6096, height: 0.8763 },
  bottom: 0,
  hinge: "right",
  style: {
    door: "raised",
    color: "#2c3b54",
    handle: "knob",
    countertop: {
      material: "stone",
      color: "#dddddd",
      edge: "rounded",
      backsplash: { pattern: "subway", color: "#94a08a", grout: "#4a4c4e", height: "ceiling", turned: 45 },
    },
  },
  at: { x: 2.1, z: -3.3 },
  angle: 0,
  placedBy: "person",
};

export const cooktop: ArrangedPiece = {
  ...cabinet,
  id: "cooktop",
  type: "base",
  size: { width: 0.762, depth: 0.6096, height: 0.8763 },
  at: { x: 1.2, z: -3.3 },
  cooktop: "smooth",
  finish: "black",
};

export const vanity: ArrangedPiece = {
  ...cabinet,
  id: "vanity",
  type: "vanity",
  size: { width: 0.9144, depth: 0.5334, height: 0.8001 },
  at: { x: -4.2, z: -3.3 },
  vanity: { fronts: "doors-and-drawers", drawersOn: "left", basin: "rectangular", tap: "brass" },
};

export const medicineCabinet: ArrangedPiece = {
  ...cabinet,
  id: "medicine-cabinet",
  type: "medicine",
  size: { width: 0.381, depth: 0.127, height: 0.6604 },
  bottom: 1.2192,
  at: { x: -4.4, z: -3.5 },
};

export const range: ArrangedPiece = {
  id: "range",
  kind: "appliance",
  type: "freestanding-range",
  size: { width: 0.762, depth: 0.7112, height: 1.1938 },
  bottom: 0,
  finish: "black-stainless",
  top: "coil",
  at: { x: 3.1, z: -3.2 },
  angle: 0,
  placedBy: "person",
};

export const dishwasher: ArrangedPiece = {
  id: "dishwasher",
  kind: "appliance",
  type: "dishwasher",
  size: { width: 0.4572, depth: 0.6096, height: 0.8763 },
  bottom: 0,
  finish: "white",
  countertop: { material: "wood", color: "#664632", edge: "chamfered" },
  at: { x: 2.6334, z: -3.3 },
  angle: 0,
  placedBy: "person",
};

export const glassShower: ArrangedPiece = {
  id: "shower",
  kind: "fitted-shower",
  size: { width: 1.524, depth: 0.9144, height: 1.9812 },
  entrance: "open",
  fixedSide: "right",
  frame: "brass",
  tile: "#94a08a",
  bench: { kind: "end", side: "right" },
  at: { x: -4.1, z: -3 },
  angle: 0,
  placedBy: "person",
};

export const showerTub: ArrangedPiece = {
  ...glassShower,
  id: "shower-tub",
  size: { width: 1.6764, depth: 0.762, height: 1.9812 },
  entrance: "tub-screen",
  at: { x: -1.8, z: -3.1 },
};

export const arrangement: Arrangement = { version: 1, pieces: [sofa, bookcase, plant] };

export function manyPlants(count: number): Arrangement {
  return { version: 1, pieces: Array.from({ length: count }, (_, index) => ({ ...plant, id: `plant ${index}` })) };
}
