import type { BufferGeometry } from "three";

import { BACK_PANEL, burnerSpots } from "../../../lib/plan/furniture/burner-spots.ts";
import { knob } from "./grips.ts";
import { countOvens } from "./ovens.ts";
import type { ApplianceToBuild } from "./surfaces.ts";

type Panel = { y: number; face: number; isAroundDisplay: boolean };

const FROM_SIDE = 0.06;
const FROM_DISPLAY = 0.035;

export function rangeKnobs(range: ApplianceToBuild, { y, face, isAroundDisplay }: Panel): BufferGeometry[] {
  const count = burnerSpots(range).length + countOvens(range.width);
  const end = range.width / 2 - FROM_SIDE;
  if (!isAroundDisplay) {
    return spread(-end, end, count).map((x) => knob(x, y, face));
  }
  const inner = (range.width * BACK_PANEL.displayShare) / 2 + FROM_DISPLAY;
  const onLeft = Math.ceil(count / 2);
  return [...spread(-end, -inner, onLeft), ...spread(inner, end, count - onLeft)].map((x) => knob(x, y, face));
}

function spread(from: number, to: number, count: number): number[] {
  return Array.from({ length: count }, (_, index) => from + ((to - from) * index) / Math.max(count - 1, 1));
}
