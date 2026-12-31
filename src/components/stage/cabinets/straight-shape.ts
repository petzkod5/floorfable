import { box } from "../products/part-shapes.ts";
import type { Layer } from "../products/product-model.ts";
import { basinLayers } from "./basin-shape.ts";
import { frontPanels } from "./front-panels.ts";
import { frontsOf, toeKickOf } from "./fronts.ts";
import { handleOn } from "./handles.ts";
import { withoutTop } from "./hollow-shape.ts";
import { BEHIND_DOOR, DOOR, REVEAL, SHADOW, STEEL, surface, toeKickSurface } from "./surfaces.ts";
import type { Cabinet } from "./surfaces.ts";
import { vanityFronts } from "./vanity-fronts.ts";

export function straightLayers(cabinet: Cabinet): Layer[] {
  return [...boxLayers(cabinet), ...frontLayers(cabinet), ...basinLayers(cabinet)];
}

function boxLayers({ type, size: { width, height, depth }, style: { color }, vanity }: Cabinet): Layer[] {
  const toeKick = toeKickOf(type);
  const tall = height - toeKick.height;
  const deep = depth - BEHIND_DOOR;
  const kick = depth - toeKick.depth;
  const body = box([width, tall, deep], [0, toeKick.height, (deep - depth) / 2]);
  const reveal = [width - REVEAL.inset * 2, tall - REVEAL.inset * 2, REVEAL.depth] as const;
  return [
    { ...surface(color), parts: [vanity ? withoutTop(body) : body] },
    {
      ...toeKickSurface(color),
      parts: toeKick.height > 0 ? [box([width, toeKick.height, kick], [0, 0, (kick - depth) / 2])] : [],
    },
    {
      color: SHADOW,
      finish: "painted",
      parts: [box([...reveal], [0, toeKick.height + REVEAL.inset, depth / 2 - DOOR - REVEAL.depth / 2])],
    },
  ];
}

function frontLayers(cabinet: Cabinet): Layer[] {
  const { door, color, handle } = cabinet.style;
  const face = cabinet.size.depth / 2;
  const fronts = cabinet.vanity ? vanityFronts(cabinet, cabinet.vanity) : frontsOf(cabinet);
  const panels = fronts.map((front) => frontPanels(front, door, face));
  return [
    { ...surface(color), parts: panels.flatMap(({ upright }) => upright) },
    { ...surface(color), grain: "x", parts: panels.flatMap(({ level }) => level) },
    { color: STEEL, finish: "metal", parts: fronts.flatMap((front) => handleOn(front, handle, face)) },
  ];
}
