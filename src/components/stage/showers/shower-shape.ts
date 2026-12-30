import { Color } from "three";
import type { BufferGeometry } from "three";

import type { ShownShower } from "../../../lib/plan/furniture/catalog.ts";
import { FRAME_LOOKS } from "../../../lib/plan/furniture/showers.ts";
import { isTubEntrance, TUB_HEIGHT } from "../../../lib/plan/furniture/tubs.ts";
import { mergeLayers } from "../appliances/appliance-shape.ts";
import { box, disc } from "../products/part-shapes.ts";
import type { Layer } from "../products/product-model.ts";
import { tiledBench } from "./bench-shape.ts";
import { frameParts } from "./shower-frame.ts";
import { TRAY_FLOOR, TRAY_TOP } from "./shower-layout.ts";
import { tiledWalls, waterParts } from "./shower-walls.ts";
import { tubBody } from "./tub-body.ts";
import { tubMetal } from "./tub-shape.ts";

const TRAY_COLOR = "#f0f0ed";
const GROUT = new Color("#8f8b84");
const GROUT_SHARE = 0.35;
const RIM = 0.055;
const DRAIN = { radius: 0.055, from: TRAY_FLOOR, to: TRAY_FLOOR + 0.004, edge: 0.002 };

const made = new Map<string, BufferGeometry>();

export function showerShape(shower: ShownShower): BufferGeometry {
  const { width, height, depth, entrance, fixedSide, frame, tile, walledSides, bench } = shower;
  const key = JSON.stringify([width, height, depth, entrance, fixedSide, frame, tile, walledSides, bench]);
  const shape = made.get(key) ?? mergeLayers(layersOf(shower));
  made.set(key, shape);
  return shape;
}

function layersOf(shower: ShownShower): Layer[] {
  const { frame, tile, entrance } = shower;
  const isTub = isTubEntrance(entrance);
  const { grout, tiles } = tiledWalls(shower, isTub ? TUB_HEIGHT : TRAY_TOP);
  const bench = tiledBench(shower);
  const metal = { color: FRAME_LOOKS[frame].color, finish: frame === "black" ? "painted" : "metal" } as const;
  const layers: Layer[] = [
    { color: TRAY_COLOR, finish: "ceramic", parts: isTub ? [tubBody(shower)] : tray(shower) },
    { color: groutFor(tile), finish: "stone", parts: [...grout, ...bench.grout] },
    { color: tile, finish: "ceramic", parts: [...tiles, ...bench.tiles] },
    { ...metal, parts: isTub ? tubMetal(shower) : [...frameParts(shower), ...waterParts(shower), disc(DRAIN, 0)] },
  ];
  return layers.filter(({ parts }) => parts.length > 0);
}

function tray({ width, depth }: ShownShower): BufferGeometry[] {
  const between = depth - RIM * 2;
  const rise = TRAY_TOP - TRAY_FLOOR;
  return [
    box([width, TRAY_FLOOR, depth], [0, 0, 0]),
    ...[-1, 1].flatMap((side) => [
      box([width, rise, RIM], [0, TRAY_FLOOR, (side * (depth - RIM)) / 2]),
      box([RIM, rise, between], [(side * (width - RIM)) / 2, TRAY_FLOOR, 0]),
    ]),
  ];
}

function groutFor(tile: string): string {
  return `#${new Color(tile).lerp(GROUT, GROUT_SHARE).getHexString()}`;
}
