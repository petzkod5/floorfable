import type { BufferGeometry } from "three";

import type { ShownShower } from "../../../lib/plan/furniture/catalog.ts";
import { BENCH_HEIGHT, benchLength, benchPart } from "../../../lib/plan/furniture/shower-benches.ts";
import type { ShowerBench } from "../../../lib/plan/furniture/shower-benches.ts";
import { gapBehind, POST, TILED_WALL } from "../../../lib/plan/furniture/shower-layout.ts";
import { distance, edgesOf, middleOf } from "../../../lib/plan/geometry.ts";
import type { Segment } from "../../../lib/plan/geometry.ts";
import { box, pillar } from "../products/part-shapes.ts";
import { TRAY_FLOOR } from "./shower-layout.ts";
import { TILE } from "./shower-walls.ts";
import type { Tiled } from "./shower-walls.ts";

type Stretch = { from: number; to: number };

const FRONT_GLASS = 0.056;
const TOP = TRAY_FLOOR + BENCH_HEIGHT;
const LEAST_PIECE = 0.02;

export function tiledBench(shower: ShownShower): Tiled {
  const { bench } = shower;
  if (!bench) {
    return { grout: [], tiles: [] };
  }
  const whole = clearOfSides(shower, bench);
  const outline = benchPart(shower, bench, whole);
  const { joint, relief } = TILE;
  const seat = cutUp(whole, bench.kind === "end" ? TILE.width : TILE.height).map(({ from, to }) =>
    pillar(benchPart(shower, bench, { fromSide: whole.fromSide, from: from + joint / 2, to: to - joint / 2 }), {
      from: TOP - relief,
      to: TOP,
    }),
  );
  return {
    grout: [pillar(outline, { from: TRAY_FLOOR, to: TOP - relief })],
    tiles: [...seat, ...edgesOf(outline).flatMap((edge) => tilesAlong(edge))],
  };
}

function clearOfSides(shower: ShownShower, bench: ShowerBench): Stretch & { fromSide: number } {
  const edgeOn = (side: "back" | "left" | "right"): number => (gapBehind(shower, side) === null ? POST : TILED_WALL);
  const { side } = bench;
  const longest = shower.depth - FRONT_GLASS;
  const length = benchLength(bench, shower);
  return {
    fromSide: edgeOn(side),
    from: edgeOn("back"),
    to: Math.min(length - (bench.kind === "corner" ? edgeOn(side) : 0), longest),
  };
}

function tilesAlong(edge: Segment): BufferGeometry[] {
  const { joint, relief } = TILE;
  const length = distance(edge.start, edge.end);
  const middle = middleOf(edge);
  const angle = Math.atan2(edge.start.z - edge.end.z, edge.end.x - edge.start.x);
  return cutUp({ from: 0, to: length }, TILE.width).flatMap((across) =>
    cutUp({ from: TRAY_FLOOR, to: TOP }, TILE.height).map((up) =>
      box(
        [across.to - across.from - joint, up.to - up.from - joint, relief],
        [(across.from + across.to - length) / 2, up.from, relief / 2],
      )
        .rotateY(angle)
        .translate(middle.x, 0, middle.z),
    ),
  );
}

function cutUp({ from, to }: Stretch, length: number): Stretch[] {
  const count = Math.max(1, Math.ceil((to - from - LEAST_PIECE) / length));
  return Array.from({ length: count }, (_, index) => ({
    from: from + index * length,
    to: index === count - 1 ? to : from + (index + 1) * length,
  }));
}
