import { Mesh } from "three";
import type { BufferGeometry } from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

import type { Place } from "../../../lib/plan/furniture/arrange.ts";
import type { ShownPiece, ShownShower } from "../../../lib/plan/furniture/catalog.ts";
import { FIRST_SHOWER } from "../../../lib/plan/furniture/showers.ts";
import { isTubEntrance } from "../../../lib/plan/furniture/tubs.ts";
import { furniturePatches } from "../indoor-light/furniture-patches.ts";
import { setPatches, withoutPatches } from "../indoor-light/patches.ts";
import { box } from "../products/part-shapes.ts";
import { SHOWER_GLASS } from "./shower-glass-material.ts";
import type { ShowerGlassMaterial } from "./shower-glass-material.ts";
import { panesOf } from "./shower-layout.ts";
import { tubPanes } from "./tub-glass.ts";

const TO_BUILD_SHADERS_EARLY: ShownShower = {
  type: "fitted-shower",
  ...FIRST_SHOWER,
  ...FIRST_SHOWER.size,
  at: { x: 0, z: 0 },
  angle: 0,
  bottom: 0,
};

export class ShowerGlass extends Mesh<BufferGeometry, ShowerGlassMaterial> {
  constructor(shower: ShownShower) {
    super(glassShape(shower), SHOWER_GLASS);
    this.receiveShadow = true;
    this.moveTo(shower);
  }

  moveTo({ at, angle }: Place, isHidden = false): void {
    this.position.set(at.x, 0, at.z);
    this.rotation.set(0, angle, 0);
    this.scale.setScalar(isHidden ? 0 : 1);
  }
}

export function hasGlass(piece: ShownPiece | null): piece is ShownShower {
  return piece?.type === "fitted-shower" && piece.entrance !== "tub";
}

export function glassInHand(piece: ShownPiece | null): BufferGeometry {
  return hasGlass(piece)
    ? withoutPatches(glassShape(piece))
    : withoutPatches(glassShape(TO_BUILD_SHADERS_EARLY)).scale(0, 0, 0);
}

function glassShape(shower: ShownShower): BufferGeometry {
  const panes = isTubEntrance(shower.entrance) ? tubPanes(shower) : panesOf(shower);
  const shape = mergeGeometries(panes.map(({ size, at }) => box(size, at)));
  const corners = shape.getAttribute("position").count;
  return setPatches(shape, furniturePatches(shape, [{ angle: 0, corners, blocksLight: false }]));
}
