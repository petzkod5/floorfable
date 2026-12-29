import type { BufferGeometry } from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

import { isSamePlace } from "../../../lib/plan/furniture/arrange.ts";
import type { Place } from "../../../lib/plan/furniture/arrange.ts";
import { isCorner } from "../../../lib/plan/furniture/cabinets.ts";
import type { ShownCabinet, ShownPiece } from "../../../lib/plan/furniture/catalog.ts";
import { COUNTERTOP, countertopOn } from "../../../lib/plan/furniture/countertops.ts";
import { layTexture } from "../lay-texture.ts";
import { paint } from "../products/fit-to.ts";
import { cornerLayers } from "./corner-shape.ts";
import { countertopLayers } from "./countertop-shape.ts";
import { fillerLayers } from "./filler-shape.ts";
import { straightLayers } from "./straight-shape.ts";
import type { Cabinet } from "./surfaces.ts";

const made = new Map<string, BufferGeometry>();

export function cabinetShape({
  cabinet: type,
  hinge,
  style,
  coveredSides = [],
  fillers = [],
  ...shown
}: ShownCabinet): BufferGeometry {
  const { width, depth, height } = shown;
  const countertop = countertopOn({ type, style });
  const size = { width, depth, height: countertop ? height - COUNTERTOP.thickness : height };
  const { door, color, handle } = style;
  const sides = [coveredSides, fillers];
  const key = JSON.stringify([type, width, depth, height, hinge, door, color, handle, countertop, sides]);
  const shape = made.get(key) ?? build({ type, size, hinge, style, coveredSides, fillers });
  made.set(key, shape);
  return shape;
}

export function movedTo(piece: ShownPiece, place: Place): ShownPiece {
  const moved = { ...piece, ...place };
  return moved.type === "cabinet" && !isSamePlace(piece, place) ? { ...moved, fillers: [] } : moved;
}

function build(cabinet: Cabinet): BufferGeometry {
  const layers = isCorner(cabinet.type) ? cornerLayers(cabinet) : straightLayers(cabinet);
  const countertop = countertopOn(cabinet);
  const top = countertop ? countertopLayers(cabinet, countertop) : [];
  const filled = [...layers, ...top, ...fillerLayers(cabinet)].filter(({ parts }) => parts.length > 0);
  return mergeGeometries(filled.map((layer) => layTexture(paint(layer), layer.grain)));
}
