import type { Spot } from "../../../lib/plan/geometry.ts";

export const ARROW_WAYS = new Map<string, Spot>([
  ["ArrowUp", { x: 0, z: -1 }],
  ["ArrowDown", { x: 0, z: 1 }],
  ["ArrowLeft", { x: -1, z: 0 }],
  ["ArrowRight", { x: 1, z: 0 }],
]);
