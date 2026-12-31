import { DoubleSide, FrontSide } from "three";

import { SURFACES } from "../../lib/materials.ts";
import type { Finish } from "../../lib/plan/flooring/flooring.ts";
import type { RoomKind } from "../../lib/plan/schema.ts";
import { Coverings } from "./coverings.ts";
import type { PaintSurface } from "./coverings.ts";
import { FloorCoverings } from "./floor-coverings.ts";
import { createRoomInFloor } from "./reflections/room-in-floor.ts";
import type { RoomInFloor } from "./reflections/room-in-floor.ts";
import { drawRisen, risenUv } from "./rising-walls.ts";
import type { SurfaceMaterial } from "./surface-material.ts";

export type { PaintSurface } from "./coverings.ts";
export type SurfaceMaterials = {
  floor: (kind: RoomKind, finish?: Finish | null) => SurfaceMaterial;
  walls: SurfaceMaterial;
  ceiling: SurfaceMaterial;
  trim: SurfaceMaterial;
  concrete: SurfaceMaterial;
  roof: SurfaceMaterial;
  floors: FloorCoverings;
  paint: (paintSurface: PaintSurface, onArrival: () => void) => () => void;
  room: RoomInFloor;
  dispose: () => void;
};

const WHITE = "#ffffff";

export function makeSurfaceMaterials(kinds: RoomKind[]): SurfaceMaterials {
  const coverings = new Coverings();
  const room = createRoomInFloor();
  const floors = new FloorCoverings(coverings, room, kinds);
  const ceiling = coverings.cover("plaster", WHITE, { side: FrontSide, vertexColors: true }).material;
  ceiling.glows = true;
  const walls = coverings.cover("plaster", WHITE, { vertexColors: true, shadowSide: DoubleSide }, risenUv()).material;
  drawRisen(walls);
  const trim = coverings.cover("plaster", SURFACES.plaster.plain, { side: DoubleSide }).material;
  const roof = coverings.cover("shingles", SURFACES.shingles.plain, { side: DoubleSide }).material;
  const concrete = coverings.cover("concrete", SURFACES.concrete.plain, { side: DoubleSide }).material;
  concrete.hideGlare();

  return {
    floor: (kind, finish) => floors.materialFor(kind, finish),
    walls,
    ceiling,
    trim,
    concrete,
    roof,
    room,
    floors,
    paint: (paintSurface, onArrival) => coverings.paint(paintSurface, onArrival),
    dispose: () => coverings.dispose(),
  };
}
