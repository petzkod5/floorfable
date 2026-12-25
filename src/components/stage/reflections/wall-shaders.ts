import { BoxGeometry, Group, Light, Mesh } from "three";
import type { Camera, Material, Scene } from "three";
import type { WebGPURenderer } from "three/webgpu";

import { buildForFloorMirror, buildForView } from "../early-shaders/build-shaders.ts";
import { SettledWish } from "../early-shaders/settled-wish.ts";
import { takeTurn } from "../early-shaders/take-turn.ts";

type Shot = { renderer: WebGPURenderer; scene: Scene; camera: Camera };

export class WallShaders {
  private readonly materials: Material[];
  private readonly wish = new SettledWish();
  private madeWith: WebGPURenderer | null = null;

  constructor(materials: Material[]) {
    this.materials = materials;
  }

  prepare(shot: Shot, findPanes: () => Mesh[]): void {
    if (this.wish.isNew(nameLighting(shot.scene))) {
      void this.make(shot, findPanes());
    }
  }

  private async make({ renderer, scene, camera }: Shot, panes: Mesh[]): Promise<void> {
    this.madeWith = renderer;
    const shape = new BoxGeometry();
    const things = new Group().add(...this.materials.map((material) => new Mesh(shape, material)), ...panes);
    const shaders = { renderer, things, camera, scene };
    try {
      await buildForView(shaders);
      await buildForFloorMirror(shaders);
    } catch (error) {
      console.warn("The shaders for mirrors couldn't be built early, so the first one may stutter.", error);
    }
    shape.dispose();
  }

  dispose(): void {
    this.wish.forget();
    if (this.madeWith) {
      void takeTurn(this.madeWith, () => this.disposeMaterials());
    } else {
      this.disposeMaterials();
    }
  }

  private disposeMaterials(): void {
    for (const material of this.materials) {
      material.dispose();
    }
  }
}

function nameLighting(scene: Scene): string {
  const parts = [scene.environment?.uuid ?? ""];
  scene.traverseVisible((thing) => {
    if (thing instanceof Light) {
      parts.push(thing.uuid);
    }
  });
  return parts.join(" ");
}
