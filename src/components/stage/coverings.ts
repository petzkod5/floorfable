import type { Node, MeshStandardNodeMaterialParameters } from "three/webgpu";

import { SURFACES } from "../../lib/materials.ts";
import type { SurfaceName } from "../../lib/materials.ts";
import type { SurfacePictures } from "../../lib/textures/paint-surface.ts";
import { SurfaceMaterial } from "./surface-material.ts";
import { createDot, createSurfaceTextures } from "./surface-textures.ts";
import type { SurfaceTextures } from "./surface-textures.ts";

export type PaintSurface = (name: SurfaceName) => Promise<SurfacePictures>;
export type Covering = { name: SurfaceName; plain: string; material: SurfaceMaterial; dispose: () => void };
type Painter = { paintSurface: PaintSurface; onArrival: () => void; asked: Set<SurfaceName> };

export class Coverings {
  private readonly flat = createDot(128, 128, 255);
  private readonly even = createDot(0, 255, 0);
  private readonly inUse = new Set<Covering>();
  private readonly painted = new Map<SurfaceName, SurfaceTextures>();
  private painter: Painter | null = null;

  cover(name: SurfaceName, plain: string, extra: MeshStandardNodeMaterialParameters, at?: Node<"vec2">): Covering {
    const white = createDot(255, 255, 255);
    const dots = { color: white, normal: this.flat, roughness: this.even, averageRoughness: 1 };
    const material = new SurfaceMaterial(dots, SURFACES[name], at);
    material.setValues({ color: plain, roughness: SURFACES[name].roughness, ...extra });
    material.plain.set(plain);
    const dispose = (): void => {
      white.dispose();
      material.dispose();
    };
    const covering = { name, plain, material, dispose };
    this.inUse.add(covering);
    this.dress(covering);
    return covering;
  }

  drop(covering: Covering): void {
    this.inUse.delete(covering);
    covering.dispose();
  }

  paint(paintSurface: PaintSurface, onArrival: () => void): () => void {
    const painter = { paintSurface, onArrival, asked: new Set<SurfaceName>() };
    this.painter = painter;
    for (const { name } of this.inUse) {
      this.askFor(name);
    }
    return () => {
      if (this.painter === painter) {
        this.painter = null;
      }
    };
  }

  dispose(): void {
    for (const resource of [this.flat, this.even, ...this.inUse]) {
      resource.dispose();
    }
    for (const { color, normal, roughness } of this.painted.values()) {
      color.dispose();
      normal.dispose();
      roughness.dispose();
    }
    this.painted.clear();
  }

  private dress(covering: Covering): void {
    const textures = this.painted.get(covering.name);
    if (textures) {
      applyTextures(covering, textures);
    } else {
      this.askFor(covering.name);
    }
  }

  private askFor(name: SurfaceName): void {
    const { painter } = this;
    if (painter && !painter.asked.has(name)) {
      painter.asked.add(name);
      void this.paintOne(name, painter);
    }
  }

  private async paintOne(name: SurfaceName, painter: Painter): Promise<void> {
    const pictures = await paintOrGiveUp(painter.paintSurface, name);
    if (!pictures || this.painter !== painter) {
      return;
    }
    const textures = createSurfaceTextures(pictures, SURFACES[name].meters);
    this.painted.set(name, textures);
    for (const covering of this.inUse) {
      if (covering.name === name) {
        applyTextures(covering, textures);
      }
    }
    painter.onArrival();
  }
}

function applyTextures({ name, plain, material }: Covering, textures: SurfaceTextures): void {
  material.show(textures);
  material.color.copy(textures.tintFor(plain));
  material.roughness = SURFACES[name].roughness / textures.averageRoughness;
}

async function paintOrGiveUp(paintSurface: PaintSurface, name: SurfaceName): Promise<SurfacePictures | null> {
  try {
    return await paintSurface(name);
  } catch (error) {
    console.warn(`The ${name} stays plain, because its texture couldn't be painted.`, error);
    return null;
  }
}
