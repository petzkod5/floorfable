import type { BufferGeometry } from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

import { isSamePlace } from "../../../lib/plan/furniture/arrange.ts";
import type { Place } from "../../../lib/plan/furniture/arrange.ts";
import type { ShownCabinet, ShownPiece, ShownShower } from "../../../lib/plan/furniture/catalog.ts";
import { countertopOn, heightWithout } from "../../../lib/plan/furniture/countertops.ts";
import { layTexture } from "../lay-texture.ts";
import { paint } from "../products/fit-to.ts";
import { bodyLayers } from "./body-shape.ts";
import { cooktopLayers } from "./cooktop-shape.ts";
import { countertopLayers } from "./countertop-shape.ts";
import { fillerLayers } from "./filler-shape.ts";
import { ovenLayers } from "./oven-shape.ts";
import type { Cabinet } from "./surfaces.ts";

const made = new Map<string, BufferGeometry>();

export function cabinetShape({
  cabinet: type,
  hinge,
  style,
  ovens,
  cooktop,
  finish,
  vanity,
  coveredSides = [],
  fillers = [],
  ...shown
}: ShownCabinet): BufferGeometry {
  const { width, depth, height } = shown;
  const countertop = countertopOn({ type, style });
  const size = { width, depth, height: heightWithout(countertop, height) };
  const { door, color, handle } = style;
  const sides = [coveredSides, fillers];
  const builtIns = {
    ...(ovens && { ovens }),
    ...(cooktop && { cooktop }),
    ...(finish && { finish }),
    ...(vanity && { vanity }),
  };
  const key = JSON.stringify([type, width, depth, height, hinge, door, color, handle, countertop, sides, builtIns]);
  const shape = made.get(key) ?? build({ type, size, hinge, style, coveredSides, fillers, ...builtIns });
  made.set(key, shape);
  return shape;
}

export function movedTo(piece: ShownPiece, place: Place): ShownPiece {
  if (isSamePlace(piece, place)) {
    return { ...piece, ...place };
  }
  const { splash: _, ...standing } = piece;
  const moved = { ...standing, ...place };
  if (moved.type === "fitted-shower") {
    return awayFromWalls(moved);
  }
  return moved.type === "cabinet" ? { ...moved, fillers: [] } : moved;
}

function awayFromWalls(shower: ShownShower): ShownShower {
  return { ...shower, walledSides: (shower.walledSides ?? []).map(({ side }) => ({ side, gap: 0 })) };
}

function build(cabinet: Cabinet): BufferGeometry {
  const countertop = countertopOn(cabinet);
  const top = countertop ? countertopLayers(cabinet, countertop) : [];
  const filled = [
    ...bodyLayers(cabinet),
    ...top,
    ...fillerLayers(cabinet),
    ...cooktopLayers(cabinet),
    ...ovenLayers(cabinet),
  ].filter(({ parts }) => parts.length > 0);
  return mergeGeometries(filled.map((layer) => layTexture(paint(layer), layer.grain)));
}
