import { DoubleSide, FrontSide, MeshStandardMaterial } from "three";
import type { MeshStandardMaterialParameters } from "three";

import { floorFor, SURFACES } from "../../lib/materials.ts";
import type { SurfaceName } from "../../lib/materials.ts";
import type { RoomKind } from "../../lib/plan/schema.ts";
import type { SurfacePictures } from "../../lib/textures/paint-surface.ts";
import { createRoomInFloor, letReflect } from "./reflections/room-in-floor.ts";
import type { RoomInFloor } from "./reflections/room-in-floor.ts";
import { drawRisen } from "./rising-walls.ts";
import { hideRepeats } from "./surface-shader.ts";
import { createDot, createSurfaceTextures } from "./surface-textures.ts";
import type { SurfaceTextures } from "./surface-textures.ts";

export type PaintSurface = (name: SurfaceName) => Promise<SurfacePictures>;
export type SurfaceMaterials = {
  floor: (kind: RoomKind) => MeshStandardMaterial;
  walls: MeshStandardMaterial;
  ceiling: MeshStandardMaterial;
  trim: MeshStandardMaterial;
  concrete: MeshStandardMaterial;
  roof: MeshStandardMaterial;
  paint: (paintSurface: PaintSurface, onArrival: () => void) => () => void;
  room: RoomInFloor;
  canReflect: boolean;
  reflect: (isOn: boolean) => void;
  dispose: () => void;
};

type Covering = { name: SurfaceName; plain: string; material: MeshStandardMaterial };
type Disposable = { dispose: () => void };

const WHITE = "#ffffff";

export function makeSurfaceMaterials(kinds: RoomKind[], isWhole = false): SurfaceMaterials {
  const flat = createDot(128, 128, 255);
  const owned = new Set<Disposable>([flat]);

  function cover(name: SurfaceName, plain: string, extra: MeshStandardMaterialParameters): Covering {
    const { meters, roughness, variety } = SURFACES[name];
    const white = createDot(255, 255, 255);
    white.repeat.setScalar(1 / meters);
    const material = new MeshStandardMaterial({
      color: plain,
      roughness,
      map: white,
      normalMap: flat,
      ...extra,
    });
    if (variety !== undefined) {
      hideRepeats(material, variety);
    }
    owned.add(white).add(material);
    return { name, plain, material };
  }

  const floorNames = [...new Set(kinds.map((kind) => floorFor(kind)))];
  const floors = floorNames.map((name) => cover(name, SURFACES[name].plain, { side: DoubleSide }));
  const ceiling = cover("plaster", WHITE, { side: FrontSide, vertexColors: true });
  const walls = cover("plaster", WHITE, { vertexColors: true, shadowSide: DoubleSide });
  drawRisen(walls.material);
  const trim = cover("plaster", SURFACES.plaster.plain, { side: DoubleSide });
  const roof = cover("shingles", SURFACES.shingles.plain, { side: DoubleSide });
  const concrete = cover("concrete", SURFACES.concrete.plain, { side: DoubleSide });
  const coverings = [...floors, ceiling, walls, trim, ...(isWhole ? [roof, concrete] : [])];
  const room = createRoomInFloor();

  return {
    floor: (kind) => findFloor(floors, kind),
    walls: walls.material,
    ceiling: ceiling.material,
    trim: trim.material,
    concrete: concrete.material,
    roof: roof.material,
    room,
    ...letFloorsReflect(floors, room),
    paint: (paintSurface, onArrival) =>
      paintAll(new Set(coverings.map(({ name }) => name)), paintSurface, (name, pictures) => {
        const textures = createSurfaceTextures(pictures, SURFACES[name].meters);
        owned.add(textures.color).add(textures.normal);
        for (const covering of coverings.filter((candidate) => candidate.name === name)) {
          applyTextures(covering, textures);
        }
        onArrival();
      }),
    dispose: () => {
      for (const resource of owned) {
        resource.dispose();
      }
    },
  };
}

function letFloorsReflect(floors: Covering[], room: RoomInFloor): Pick<SurfaceMaterials, "canReflect" | "reflect"> {
  const switches = floors
    .filter(({ name }) => SURFACES[name].reflects > 0)
    .map(({ name, material }) => letReflect(material, SURFACES[name].reflects, room));
  return {
    canReflect: switches.length > 0,
    reflect: (isOn) => {
      for (const switchReflection of switches) {
        switchReflection(isOn);
      }
    },
  };
}

function findFloor(floors: Covering[], kind: RoomKind): MeshStandardMaterial {
  const floor = floors.find(({ name }) => name === floorFor(kind));
  if (!floor) {
    throw new Error(`These materials were made for a home with no ${kind}.`);
  }
  return floor.material;
}

function applyTextures({ plain, material }: Covering, { color, normal, tintFor }: SurfaceTextures): void {
  material.map = color;
  material.normalMap = normal;
  material.color.copy(tintFor(plain));
}

function paintAll(
  names: Set<SurfaceName>,
  paintSurface: PaintSurface,
  onPainted: (name: SurfaceName, pictures: SurfacePictures) => void,
): () => void {
  let isStopped = false;

  async function paintOne(name: SurfaceName): Promise<void> {
    const pictures = await paintOrGiveUp(paintSurface, name);
    if (pictures && !isStopped) {
      onPainted(name, pictures);
    }
  }

  for (const name of names) {
    void paintOne(name);
  }
  return () => {
    isStopped = true;
  };
}

async function paintOrGiveUp(paintSurface: PaintSurface, name: SurfaceName): Promise<SurfacePictures | null> {
  try {
    return await paintSurface(name);
  } catch (error) {
    console.warn(`The ${name} stays plain, because its texture couldn't be painted.`, error);
    return null;
  }
}
