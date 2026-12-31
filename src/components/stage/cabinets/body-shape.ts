import { isCorner } from "../../../lib/plan/furniture/cabinets.ts";
import type { Layer } from "../products/product-model.ts";
import { cornerLayers } from "./corner-shape.ts";
import { mirroredLayers } from "./mirrored-doors.ts";
import { straightLayers } from "./straight-shape.ts";
import type { Cabinet } from "./surfaces.ts";

export function bodyLayers(cabinet: Cabinet): Layer[] {
  if (cabinet.type === "medicine") {
    return mirroredLayers(cabinet);
  }
  return isCorner(cabinet.type) ? cornerLayers(cabinet) : straightLayers(cabinet);
}
