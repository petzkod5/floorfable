import type { BufferGeometry } from "three";

import type { ShowerSide, ShownShower, WalledSide } from "../../../lib/plan/furniture/catalog.ts";
import { benchReach } from "../../../lib/plan/furniture/shower-benches.ts";
import { gapBehind, POST, TILED_WALL } from "../../../lib/plan/furniture/shower-layout.ts";
import { box, rod, roller } from "../products/part-shapes.ts";
import type { Triple } from "../products/part-shapes.ts";
import { drum } from "../products/round-shapes.ts";
import { TRAY_TOP } from "./shower-layout.ts";

export type Tiled = { grout: BufferGeometry[]; tiles: BufferGeometry[] };
type OnWall = { side: ShowerSide; across: number; out: number };
type Heights = { bottom: number; valve: number };

export const TILE = { width: 0.6096, height: 0.3048, joint: 0.003, relief: 0.002 };
const LEAST_GAP = 0.0002;
const OVER_TRAY: Heights = { bottom: TRAY_TOP, valve: 1.1 };
const VALVE = { radius: 0.075, plate: 0.012, knob: 0.018, reach: 0.055 };
const ARM = { y: 1.9, reach: 0.34, radius: 0.011 };
const HEAD: Triple = [0.23, 0.014, 0.23];
const TOWARD_FIXED_GLASS = 0.25;
const TURNS: Record<ShowerSide, number> = { back: 0, left: Math.PI / 2, right: -Math.PI / 2 };

export function tiledWalls(shower: ShownShower, bottom: number): Tiled {
  const walls = (shower.walledSides ?? []).map((walled) => tiledWall(shower, walled, bottom));
  return { grout: walls.flatMap(({ grout }) => grout), tiles: walls.flatMap(({ tiles }) => tiles) };
}

function tiledWall(shower: ShownShower, { side, gap }: WalledSide, bottom: number): Tiled {
  const { height, width, depth } = shower;
  const length = side === "back" ? width : depth;
  const grout = TILED_WALL - TILE.relief;
  const toWall = Math.max(gap, LEAST_GAP);
  const parts = {
    grout: [
      box([length, height - bottom, grout], [0, bottom, grout / 2]),
      box([length, height, toWall], [0, 0, -toWall / 2]),
    ],
    tiles: tilesOn(length, { bottom, top: height }),
  };
  return {
    grout: parts.grout.map((part) => against(shower, side, part)),
    tiles: parts.tiles.map((part) => against(shower, side, part)),
  };
}

function tilesOn(length: number, { bottom, top }: { bottom: number; top: number }): BufferGeometry[] {
  const { joint, relief } = TILE;
  const tall = top - bottom;
  const columns = Array.from({ length: Math.ceil(length / TILE.width) }, (_, index) => index * TILE.width);
  const rows = Array.from({ length: Math.ceil(tall / TILE.height) }, (_, index) => index * TILE.height);
  return rows.flatMap((up) =>
    columns.map((start) => {
      const wide = Math.min(TILE.width, length - start);
      const high = Math.min(TILE.height, tall - up);
      const x = start + wide / 2 - length / 2;
      return box([wide - joint, high - joint, relief], [x, bottom + up, TILED_WALL - relief / 2]);
    }),
  );
}

export function waterParts(shower: ShownShower): BufferGeometry[] {
  return waterAt(shower, whereWaterComes(shower), OVER_TRAY);
}

export function waterAt(
  shower: ShownShower,
  { side, across, out }: OnWall,
  { bottom, valve: y }: Heights,
): BufferGeometry[] {
  const { radius, plate, knob, reach } = VALVE;
  const riser = shower.height - bottom;
  const parts = [
    roller([plate, radius], [across, y, out + plate / 2]),
    roller([reach, knob], [across, y, out + reach / 2]),
    box([0.014, 0.09, 0.012], [across, y - 0.09, out + reach - 0.006]),
    roller([plate, 0.03], [across, ARM.y, out + plate / 2]),
    roller([ARM.reach, ARM.radius], [across, ARM.y, out + ARM.reach / 2]),
    drum(HEAD, [across, ARM.y - ARM.radius - HEAD[1], out + ARM.reach - 0.02]),
    ...(gapBehind(shower, side) === null
      ? [rod([riser, ARM.radius], [across, bottom + riser / 2, out], Math.PI / 2)]
      : []),
  ];
  return parts.map((part) => against(shower, side, part));
}

function whereWaterComes(shower: ShownShower): OnWall {
  const { entrance, fixedSide, width, bench } = shower;
  const isTiled = (side: ShowerSide): boolean => gapBehind(shower, side) !== null;
  const opposite: ShowerSide = fixedSide === "left" ? "right" : "left";
  const beside: ShowerSide[] = entrance === "hinged" ? [opposite, fixedSide] : [fixedSide, opposite];
  const side = beside.find((one) => isTiled(one) && one !== bench?.side);
  if (side) {
    return { side, across: 0, out: TILED_WALL };
  }
  const backWall = { side: "back", out: isTiled("back") ? TILED_WALL : POST } as const;
  if (bench) {
    return { ...backWall, across: ((bench.side === "left" ? 1 : -1) * benchReach(bench, 0)) / 2 };
  }
  const toward = fixedSide === "left" ? -TOWARD_FIXED_GLASS : TOWARD_FIXED_GLASS;
  const across = entrance === "open" ? toward * width : 0;
  return { ...backWall, across };
}

export function against({ width, depth }: ShownShower, side: ShowerSide, part: BufferGeometry): BufferGeometry {
  const out = side === "back" ? depth / 2 : width / 2;
  return part.translate(0, 0, -out).rotateY(TURNS[side]);
}
