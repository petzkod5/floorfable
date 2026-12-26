import type { BufferGeometry } from "three";
import { mergeVertices } from "three/addons/utils/BufferGeometryUtils.js";

import { loft } from "./loft.ts";
import { finishPart } from "./part-shapes.ts";
import type { Triple } from "./part-shapes.ts";

const OPENING = 0.82;
const ROUND = 36;
const AROUND_EDGE = 16;
const ARM_TOP = 21.5;
const BACK_RISE = 8.5;
const MIDDLE_RADIUS = 14.1;
const HALF_THICKNESS = 2.5;

export function barrelBack(): BufferGeometry {
  const slices = Array.from({ length: ROUND + 1 }, (_, step) => sliceAt(step / ROUND));
  const smooth = mergeVertices(loft(slices), 0.001);
  smooth.computeVertexNormals();
  return finishPart(smooth);
}

function sliceAt(share: number): Triple[] {
  const angle = OPENING + share * 2 * (Math.PI - OPENING);
  const fromEnd = Math.min(share, 1 - share) * 7;
  const fullness = 0.1 + 0.9 * Math.sin(Math.min(1, fromEnd * 2) * (Math.PI / 2));
  const height = ARM_TOP - 1 + BACK_RISE * ((1 - Math.cos(angle)) / 2) ** 1.3;
  return Array.from({ length: AROUND_EDGE }, (_, step) => {
    const around = (step / AROUND_EDGE) * 2 * Math.PI;
    const y = 1 + (height / 2) * (1 + squared(Math.sin(around), 0.35) * (0.93 + 0.07 * fullness));
    const bulge = 1.1 * Math.sin(Math.PI * Math.min(1, y / 24));
    const radius = MIDDLE_RADIUS + bulge + squared(Math.cos(around), 0.6) * HALF_THICKNESS * fullness;
    return [Math.sin(angle) * radius, y, Math.cos(angle) * radius];
  });
}

function squared(value: number, power: number): number {
  return Math.sign(value) * Math.abs(value) ** power;
}
