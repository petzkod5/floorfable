import type { BufferGeometry } from "three";

import { countertopOn } from "../../../lib/plan/furniture/countertops.ts";
import { fillerOutline } from "../../../lib/plan/furniture/filler-outline.ts";
import { pillar } from "../products/part-shapes.ts";
import type { Layer } from "../products/product-model.ts";
import { fillerTop } from "./countertop-shape.ts";
import { toeKickOf } from "./fronts.ts";
import { BEHIND_DOOR, surface, toeKickSurface } from "./surfaces.ts";
import type { Cabinet } from "./surfaces.ts";

type Row = { from: number; to: number };

export function fillerLayers(cabinet: Cabinet): Layer[] {
  const { type, size, style, fillers } = cabinet;
  const kick = toeKickOf(type);
  const countertop = countertopOn(cabinet);
  const strips = (setBack: number, row: Row): BufferGeometry[] =>
    row.to > row.from ? fillers.map((filler) => pillar(fillerOutline(cabinet, filler, -setBack), row)) : [];
  return [
    { ...surface(style.color), parts: strips(BEHIND_DOOR, { from: kick.height, to: size.height }) },
    { ...toeKickSurface(style.color), parts: strips(kick.depth, { from: 0, to: kick.height }) },
    ...(countertop ? fillers.map((filler) => fillerTop(cabinet, filler, countertop)) : []),
  ];
}
