import type { BufferGeometry } from "three";

import type { ShownShower } from "../../../lib/plan/furniture/catalog.ts";
import { gapBehind, TILED_WALL } from "../../../lib/plan/furniture/shower-layout.ts";
import { TUB_HEIGHT } from "../../../lib/plan/furniture/tubs.ts";
import { roller } from "../products/part-shapes.ts";
import { against, waterAt } from "./shower-walls.ts";
import { tubDrain } from "./tub-body.ts";
import { tubFrame } from "./tub-glass.ts";

const PIPE_ON_RIM = 0.04;
const VALVE_ABOVE = 0.36;
const SPOUT = { above: 0.11, reach: 0.15, radius: 0.022, tip: 0.03, drop: 0.012 };

export function tubMetal(tub: ShownShower): BufferGeometry[] {
  const out = gapBehind(tub, tub.fixedSide) === null ? PIPE_ON_RIM : TILED_WALL;
  const onEnd = { side: tub.fixedSide, across: 0, out };
  return [
    ...tubFrame(tub),
    ...waterAt(tub, onEnd, { bottom: TUB_HEIGHT, valve: TUB_HEIGHT + VALVE_ABOVE }),
    ...spout(out).map((part) => against(tub, tub.fixedSide, part)),
    tubDrain(tub),
  ];
}

function spout(out: number): BufferGeometry[] {
  const { above, reach, radius, tip, drop } = SPOUT;
  const y = TUB_HEIGHT + above;
  return [
    roller([reach, radius], [0, y, out + reach / 2]),
    roller([tip, radius], [0, y - drop, out + reach - tip / 2]),
  ];
}
