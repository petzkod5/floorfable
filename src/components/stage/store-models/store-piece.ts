import { Matrix4, Mesh, Vector2, Vector3 } from "three";
import type { BufferGeometry } from "three";
import type { MeshStandardNodeMaterial } from "three/webgpu";

import type { Place } from "../../../lib/plan/furniture/arrange.ts";
import type { ShownProduct } from "../../../lib/plan/furniture/catalog.ts";
import { readSpots } from "./light-boxes.ts";
import type { FaceSpots, LightBoxes } from "./light-boxes.ts";

type Model = { shape: BufferGeometry; size: Vector3; material: MeshStandardNodeMaterial };
type Lighting = { boxes: LightBoxes; box: number };

export class StorePiece extends Mesh<BufferGeometry, MeshStandardNodeMaterial> {
  readonly modelSize: Vector3;
  readonly shade = new Vector2(0, 0);
  private readonly drawnScale: Vector3;
  private readonly lighting: Lighting | null;
  private readonly known: FaceSpots = { x: new Matrix4(), y: new Matrix4(), z: new Matrix4() };

  constructor({ shape, size, material }: Model, product: ShownProduct, lighting: Lighting | null) {
    super(shape, material);
    const { width, height, depth } = product;
    this.modelSize = size;
    this.drawnScale = new Vector3(width, height, depth).divide(size);
    this.lighting = lighting;
    this.castShadow = true;
    this.receiveShadow = true;
    this.moveTo(product);
  }

  moveTo({ at, angle }: Place, isHidden = false): void {
    this.position.set(at.x, 0, at.z);
    this.rotation.set(0, angle, 0);
    this.scale.copy(this.drawnScale).multiplyScalar(isHidden ? 0 : 1);
  }

  glowFrom(bottom: number): void {
    this.shade.set(bottom / this.drawnScale.y, 1);
  }

  spots(): FaceSpots | null {
    return this.lighting && readSpots(this.lighting.boxes, this.lighting.box, this.known);
  }
}
