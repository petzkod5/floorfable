import { BACK_PANEL, burnerSpots } from "../../../lib/plan/furniture/burner-spots.ts";
import type { Layer } from "../products/product-model.ts";
import { frontKnobs } from "./knobs.ts";
import { countOvens } from "./ovens.ts";
import type { ApplianceToBuild } from "./surfaces.ts";

type KnobPanel = { y: number; face: number; isAroundDisplay: boolean };

const FROM_SIDE = 0.06;
const FROM_DISPLAY = 0.035;

export function rangeKnobs(range: ApplianceToBuild, { y, face, isAroundDisplay }: KnobPanel): Layer[] {
  const count = burnerSpots(range).length + countOvens(range.width);
  const end = range.width / 2 - FROM_SIDE;
  const inner = (range.width * BACK_PANEL.displayShare) / 2 + FROM_DISPLAY;
  const onLeft = spread(end, inner, Math.ceil(count / 2));
  const places = isAroundDisplay
    ? [...onLeft.map((x) => -x), ...onLeft.slice(0, Math.floor(count / 2))]
    : spread(-end, end, count);
  return frontKnobs(
    places.map((x) => [x, y, face]),
    range.finish,
  );
}

function spread(from: number, to: number, count: number): number[] {
  return Array.from({ length: count }, (_, index) => from + ((to - from) * index) / Math.max(count - 1, 1));
}
