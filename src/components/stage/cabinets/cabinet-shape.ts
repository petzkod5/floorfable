import type { BufferGeometry } from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

import { isWoodColor } from "../../../lib/plan/furniture/cabinets.ts";
import type { Cabinet as PlacedCabinet } from "../../../lib/plan/furniture/cabinets.ts";
import type { ShownCabinet } from "../../../lib/plan/furniture/catalog.ts";
import { layTexture } from "../lay-texture.ts";
import { paint } from "../products/fit-to.ts";
import { shade } from "../products/general-colors.ts";
import { box } from "../products/part-shapes.ts";
import type { Layer } from "../products/product-model.ts";
import { DOOR, frontPanels } from "./front-panels.ts";
import { frontsOf, toeKickOf } from "./fronts.ts";
import { handleOn } from "./handles.ts";

type Cabinet = Omit<PlacedCabinet, "bottom">;

const REVEAL = { depth: 0.004, inset: 0.002 };
const SHADOW = "#1c1a18";
const STEEL = "#a9abad";
const TOE_KICK_SHADE = 0.35;

const made = new Map<string, BufferGeometry>();

export function cabinetShape({ cabinet: type, width, depth, height, hinge, style }: ShownCabinet): BufferGeometry {
  const size = { width, depth, height };
  const { door, color, handle } = style;
  const key = JSON.stringify([type, width, depth, height, hinge, door, color, handle]);
  const shape = made.get(key) ?? build({ type, size, hinge, style });
  made.set(key, shape);
  return shape;
}

function build(cabinet: Cabinet): BufferGeometry {
  const layers = [...boxLayers(cabinet), ...frontLayers(cabinet)].filter(({ parts }) => parts.length > 0);
  return mergeGeometries(layers.map((layer) => layTexture(paint(layer), layer.grain)));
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
      ...surface(shade(color, TOE_KICK_SHADE)),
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

function surface(color: string): Pick<Layer, "color" | "finish" | "grain"> {
  return { color, finish: isWoodColor(color) ? "wood" : "painted", grain: "y" };
}
