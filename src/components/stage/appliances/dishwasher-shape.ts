import { inches } from "../../../lib/plan/furniture/cabinets.ts";
import { toeKickOf } from "../cabinets/fronts.ts";
import { box } from "../products/part-shapes.ts";
import { onBothSides } from "../products/product-model.ts";
import { handleBar } from "./grips.ts";
import { GAP, GLASS, REVEAL, SHADOW, surfacesOf } from "./surfaces.ts";
import type { ApplianceLayers, ApplianceToBuild } from "./surfaces.ts";

const DOOR = inches(1.75);
const STRIP = 0.075;
const DISPLAY = 0.16;
const HANDLE = { belowTop: 0.05, share: 0.84 };

export function dishwasherLayers({ width, height, depth, finish }: ApplianceToBuild): ApplianceLayers {
  const { front, side, handle } = surfacesOf(finish);
  const kick = toeKickOf("base");
  const [face, wide, tall] = [depth / 2, width - GAP, height - kick.height];
  const [deep, kickDeep] = [depth - DOOR - REVEAL, depth - kick.depth];
  const doorTo = height - STRIP;
  const middle = face - DOOR / 2;
  const besideDisplay = (wide - DISPLAY) / 2;
  const door = box([wide, doorTo - kick.height - GAP, DOOR], [0, kick.height, middle]);
  const strip = onBothSides((end) => [
    box([besideDisplay, STRIP - GAP, DOOR], [(end * (DISPLAY + besideDisplay)) / 2, doorTo, middle]),
  ]);
  const reveal = box([wide, tall - GAP, REVEAL], [0, kick.height, face - DOOR - REVEAL / 2]);
  return {
    body: [
      { ...side, parts: [box([width, tall, deep], [0, kick.height, (deep - depth) / 2])] },
      { ...SHADOW, parts: [box([width, kick.height, kickDeep], [0, 0, (kickDeep - depth) / 2]), reveal] },
      { ...front, grain: "x", parts: [door, ...strip] },
      { ...GLASS, parts: [box([DISPLAY, STRIP - GAP, DOOR], [0, doorTo, middle])] },
    ],
    grips: [
      {
        ...handle,
        parts: handleBar({ x: 0, y: doorTo - HANDLE.belowTop, length: width * HANDLE.share, isLevel: true }, face),
      },
    ],
  };
}
