import type { Spot } from "../../../lib/plan/geometry.ts";

export type Direction = { label: string; sign: string; way: Spot };

export const DIRECTIONS: Direction[] = [
  { label: "left", sign: "←", way: { x: -1, z: 0 } },
  { label: "up", sign: "↑", way: { x: 0, z: -1 } },
  { label: "down", sign: "↓", way: { x: 0, z: 1 } },
  { label: "right", sign: "→", way: { x: 1, z: 0 } },
];
