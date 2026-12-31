import { Matrix4, Mesh, Vector3 } from "three";
import type { BufferGeometry } from "three";
import type { MeshStandardNodeMaterial } from "three/webgpu";

import type { Place } from "../../../lib/plan/furniture/arrange.ts";
import type { ShownProduct } from "../../../lib/plan/furniture/catalog.ts";
import { readSpots } from "./light-boxes.ts";
import type { FaceSpots, LightBoxes } from "./light-boxes.ts";
import type { Surfaces } from "./split-glass.ts";
import { StoreGlass } from "./store-glass.ts";

type Model = Surfaces & { size: Vector3; material: MeshStandardNodeMaterial; glassMaterial: MeshStandardNodeMaterial };
type Lighting = { boxes: LightBoxes; box: number };

export class StorePiece extends Mesh<BufferGeometry, MeshStandardNodeMaterial> {
  readonly modelSize: Vector3;
  private readonly drawnScale: Vector3;
  private readonly lighting: Lighting | null;
  private readonly known: FaceSpots = { x: new Matrix4(), y: new Matrix4(), z: new Matrix4() };

  constructor(
    { solid, glass, size, material, glassMaterial }: Model,
    product: ShownProduct,
    lighting: Lighting | null,
  ) {
    super(solid, material);
    const { width, height, depth } = product;
    this.modelSize = size;
    this.drawnScale = new Vector3(width, height, depth).divide(size);
    this.lighting = lighting;
    this.castShadow = true;
    this.receiveShadow = true;
    if (glass) {
      this.add(new StoreGlass(glass, glassMaterial));
    }
    this.moveTo(product);
  }

  moveTo({ at, angle }: Place, isHidden = false): void {
    this.position.set(at.x, 0, at.z);
    this.rotation.set(0, angle, 0);
    this.scale.copy(this.drawnScale).multiplyScalar(isHidden ? 0 : 1);
  }

  spots(): FaceSpots | null {
    return this.lighting && readSpots(this.lighting.boxes, this.lighting.box, this.known);
  }
}
