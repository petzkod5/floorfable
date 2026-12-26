import type { BufferGeometry } from "three";

import { curveOf } from "./drawn-shapes.ts";
import { creasedLoft } from "./loft.ts";
import type { Triple } from "./part-shapes.ts";

export type Station = { z: number; y: number; half: number; curl: number };
type Skin = { lift: number; thick: number; trim?: number };

const LENGTH_STEPS = 36;
const ACROSS_STEPS = 12;
const END_SHARE = 0.16;
const END_WIDTH = 0.6;

export function shell(stations: Station[], { lift, thick, trim = 0 }: Skin): BufferGeometry {
  const path = curveOf(stations.map(({ z, y }) => [0, y, z]));
  const sizes = curveOf(stations.map(({ half, curl }, index) => [half, curl, index * 10]));
  const slices = Array.from({ length: LENGTH_STEPS + 1 }, (_, step) => {
    const share = (1 - Math.cos((step / LENGTH_STEPS) * Math.PI)) / 2;
    const { y, z } = path.getPoint(share);
    const along = path.getTangent(share);
    const { x: half, y: curl } = sizes.getPoint(share);
    const inFromEnd = Math.min(1, Math.min(share, 1 - share) / END_SHARE);
    const fullness = END_WIDTH + (1 - END_WIDTH) * Math.sqrt(1 - (1 - inFromEnd) ** 2);
    const pointAt = (across: number, side: 1 | -1): Triple => {
      const edge = Math.sqrt(1 - across ** 6);
      const up = lift + curl * across ** 2 + side * (thick / 2) * edge;
      return [(half - trim) * fullness * across, y - along.z * up, z + along.y * up];
    };
    return ringOf(pointAt).toReversed();
  });
  return creasedLoft(slices);
}

function ringOf(pointAt: (across: number, side: 1 | -1) => Triple): Triple[] {
  const across = Array.from({ length: ACROSS_STEPS + 1 }, (_, step) => (step / ACROSS_STEPS) * 2 - 1);
  return [
    ...across.map((share) => pointAt(share, 1)),
    ...across
      .slice(1, -1)
      .toReversed()
      .map((share) => pointAt(share, -1)),
  ];
}
