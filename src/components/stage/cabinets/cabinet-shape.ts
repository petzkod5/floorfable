import type { BufferGeometry } from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

import { isCorner } from "../../../lib/plan/furniture/cabinets.ts";
import type { ShownCabinet } from "../../../lib/plan/furniture/catalog.ts";
import { COUNTERTOP, countertopOn } from "../../../lib/plan/furniture/countertops.ts";
import { layTexture } from "../lay-texture.ts";
import { paint } from "../products/fit-to.ts";
import { box } from "../products/part-shapes.ts";
import type { Layer } from "../products/product-model.ts";
import { cornerLayers } from "./corner-shape.ts";
import { countertopLayers } from "./countertop-shape.ts";
import { DOOR, frontPanels } from "./front-panels.ts";
import { frontsOf, toeKickOf } from "./fronts.ts";
import { handleOn } from "./handles.ts";
import { REVEAL, SHADOW, STEEL, surface, toeKickSurface } from "./surfaces.ts";
import type { Cabinet } from "./surfaces.ts";

const made = new Map<string, BufferGeometry>();

export function cabinetShape({
  cabinet: type,
  hinge,
  style,
  coveredSides = [],
  ...shown
}: ShownCabinet): BufferGeometry {
  const { width, depth, height } = shown;
  const countertop = countertopOn({ type, style });
  const size = { width, depth, height: countertop ? height - COUNTERTOP.thickness : height };
  const { door, color, handle } = style;
  const key = JSON.stringify([type, width, depth, height, hinge, door, color, handle, countertop, coveredSides]);
  const shape = made.get(key) ?? build({ type, size, hinge, style, coveredSides });
  made.set(key, shape);
  return shape;
}

function build(cabinet: Cabinet): BufferGeometry {
  const layers = isCorner(cabinet.type) ? cornerLayers(cabinet) : [...boxLayers(cabinet), ...frontLayers(cabinet)];
  const countertop = countertopOn(cabinet);
  const filled = [...layers, ...(countertop ? countertopLayers(cabinet, countertop) : [])].filter(
    ({ parts }) => parts.length > 0,
  );
  return mergeGeometries(filled.map((layer) => layTexture(paint(layer), layer.grain)));
}

function boxLayers({ type, size: { width, height, depth }, style: { color } }: Cabinet): Layer[] {
  const toeKick = toeKickOf(type);
  const tall = height - toeKick.height;
  const deep = depth - DOOR - REVEAL.depth;
  const kick = depth - toeKick.depth;
  const reveal = [width - REVEAL.inset * 2, tall - REVEAL.inset * 2, REVEAL.depth] as const;
  return [
    { ...surface(color), parts: [box([width, tall, deep], [0, toeKick.height, (deep - depth) / 2])] },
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
  const fronts = frontsOf(cabinet);
  const panels = fronts.map((front) => frontPanels(front, door, face));
  return [
    { ...surface(color), parts: panels.flatMap(({ upright }) => upright) },
    { ...surface(color), grain: "x", parts: panels.flatMap(({ level }) => level) },
    { color: STEEL, finish: "metal", parts: fronts.flatMap((front) => handleOn(front, handle, face)) },
  ];
}
