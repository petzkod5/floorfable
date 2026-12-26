import { DoubleSide, FrontSide } from "three";
import type { Node, MeshStandardNodeMaterialParameters } from "three/webgpu";

import { floorFor, SURFACES } from "../../lib/materials.ts";
import type { SurfaceName } from "../../lib/materials.ts";
import type { RoomKind } from "../../lib/plan/schema.ts";
import type { SurfacePictures } from "../../lib/textures/paint-surface.ts";
import { createRoomInFloor } from "./reflections/room-in-floor.ts";
import type { RoomInFloor } from "./reflections/room-in-floor.ts";
import { drawRisen, risenUv } from "./rising-walls.ts";
import { SurfaceMaterial } from "./surface-material.ts";
import { createDot, createSurfaceTextures } from "./surface-textures.ts";
import type { SurfaceTextures } from "./surface-textures.ts";

export type PaintSurface = (name: SurfaceName) => Promise<SurfacePictures>;
export type SurfaceMaterials = {
  floor: (kind: RoomKind) => SurfaceMaterial;
  walls: SurfaceMaterial;
  ceiling: SurfaceMaterial;
  trim: SurfaceMaterial;
  concrete: SurfaceMaterial;
  roof: SurfaceMaterial;
  paint: (paintSurface: PaintSurface, onArrival: () => void) => () => void;
  room: RoomInFloor;
  canReflect: boolean;
  reflect: (isOn: boolean) => void;
  dispose: () => void;
};

type Covering = { name: SurfaceName; plain: string; material: SurfaceMaterial };
type Disposable = { dispose: () => void };

const WHITE = "#ffffff";

export function makeSurfaceMaterials(kinds: RoomKind[]): SurfaceMaterials {
  const flat = createDot(128, 128, 255);
  const even = createDot(0, 255, 0);
  const owned = new Set<Disposable>([flat, even]);

  function cover(
    name: SurfaceName,
    plain: string,
    extra: MeshStandardNodeMaterialParameters,
    at?: Node<"vec2">,
  ): Covering {
    const white = createDot(255, 255, 255);
    const dots = { color: white, normal: flat, roughness: even, averageRoughness: 1 };
    const material = new SurfaceMaterial(dots, SURFACES[name], at);
    material.setValues({ color: plain, roughness: SURFACES[name].roughness, ...extra });
    material.plain.set(plain);
    owned.add(white).add(material);
    return { name, plain, material };
  }

  const floorNames = [...new Set(kinds.map((kind) => floorFor(kind)))];
  const floors = floorNames.map((name) => cover(name, SURFACES[name].plain, { side: DoubleSide }));
  const ceiling = glowing(cover("plaster", WHITE, { side: FrontSide, vertexColors: true }));
  const walls = cover("plaster", WHITE, { vertexColors: true, shadowSide: DoubleSide }, risenUv());
  drawRisen(walls.material);
  const trim = cover("plaster", SURFACES.plaster.plain, { side: DoubleSide });
  const roof = cover("shingles", SURFACES.shingles.plain, { side: DoubleSide });
  const concrete = withoutGlare(cover("concrete", SURFACES.concrete.plain, { side: DoubleSide }));
  const coverings = [...floors, ceiling, walls, trim, roof, concrete];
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
        owned.add(textures.color).add(textures.normal).add(textures.roughness);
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

function withoutGlare(covering: Covering): Covering {
  covering.material.hideGlare();
  return covering;
}

function glowing(covering: Covering): Covering {
  covering.material.glows = true;
  return covering;
}

function letFloorsReflect(floors: Covering[], room: RoomInFloor): Pick<SurfaceMaterials, "canReflect" | "reflect"> {
  const polished = floors.filter(({ name }) => SURFACES[name].reflects > 0);
  return {
    canReflect: polished.length > 0,
    reflect: (isOn) => {
      for (const { name, material } of polished) {
        material.reflect(isOn ? { room, strongest: SURFACES[name].reflects } : null);
      }
    },
  };
}

function findFloor(floors: Covering[], kind: RoomKind): SurfaceMaterial {
  const floor = floors.find(({ name }) => name === floorFor(kind));
  if (!floor) {
    throw new Error(`These materials were made for a home with no ${kind}.`);
  }
  return floor.material;
}

function applyTextures({ name, plain, material }: Covering, textures: SurfaceTextures): void {
  material.show(textures);
  material.color.copy(textures.tintFor(plain));
  material.roughness = SURFACES[name].roughness / textures.averageRoughness;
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
