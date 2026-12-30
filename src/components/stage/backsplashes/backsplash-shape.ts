import { Shape, ShapeGeometry, Vector2 } from "three";
import type { BufferGeometry } from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

import { turnShown } from "../../../lib/plan/furniture/backsplashes.ts";
import type { TileTurn } from "../../../lib/plan/furniture/backsplashes.ts";
import type { Splash, SplashPanel } from "../../../lib/plan/furniture/catalog.ts";
import type { TiledPattern } from "../../../lib/plan/furniture/tile-sizes.ts";
import { mergeLayers } from "../appliances/appliance-shape.ts";
import { groutInContrastTo } from "../products/grout-color.ts";
import { box, finishPart } from "../products/part-shapes.ts";
import type { Layer } from "../products/product-model.ts";
import { tileOutlines } from "./tile-outlines.ts";

const THICKNESS = 0.005;
const RELIEF = 0.002;
const FACES_AWAY = -0.5;

const made = new Map<string, BufferGeometry>();
const joined = new WeakMap<BufferGeometry, Map<BufferGeometry, BufferGeometry>>();

export function withSplash(piece: BufferGeometry, splash: Splash): BufferGeometry {
  const added = splashShape(splash);
  const known = joined.get(piece) ?? new Map<BufferGeometry, BufferGeometry>();
  const shape = known.get(added) ?? mergeGeometries([piece, added]);
  known.set(added, shape);
  joined.set(piece, known);
  return shape;
}

export function splashShape(splash: Splash): BufferGeometry {
  const key = JSON.stringify([splash.look, splash.panels]);
  const shape = made.get(key) ?? mergeLayers(layersOf(splash));
  made.set(key, shape);
  return shape;
}

function layersOf({ look, panels }: Splash): Layer[] {
  const { pattern, color, grout } = look;
  if (pattern === "slab") {
    return [{ color, finish: "stone", grain: "x", parts: panels.map((panel) => backing(panel, THICKNESS)) }];
  }
  return [
    { color, finish: "ceramic", parts: panels.flatMap((panel) => tilesOn(panel, pattern, turnShown(look))) },
    {
      color: grout ?? groutInContrastTo(color),
      finish: "stone",
      parts: panels.map((panel) => backing(panel, THICKNESS - RELIEF)),
    },
  ];
}

function backing(panel: SplashPanel, thickness: number): BufferGeometry {
  const { width, bottom, top } = panel;
  const block = box([width, top - bottom, thickness], [width / 2, bottom, thickness / 2]);
  return onWall(withoutBack(block), panel);
}

function withoutBack(block: BufferGeometry): BufferGeometry {
  const normal = block.getAttribute("normal");
  const corners = Array.from({ length: normal.count }, (_, corner) => corner);
  return block
    .setIndex(corners.filter((corner) => normal.getZ(corner) > FACES_AWAY && normal.getY(corner) > FACES_AWAY))
    .toNonIndexed();
}

function tilesOn(panel: SplashPanel, pattern: TiledPattern, turned: TileTurn): BufferGeometry[] {
  return tileOutlines(panel, pattern, turned).map((outline) => {
    const tile = new ShapeGeometry(new Shape(outline.map(({ along, up }) => new Vector2(along, up))));
    return onWall(finishPart(tile, [0, 0, THICKNESS]), panel);
  });
}

function onWall(part: BufferGeometry, { at, turn }: SplashPanel): BufferGeometry {
  return part.rotateY(turn).translate(at.x, 0, at.z);
}
