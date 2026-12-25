import { HalfFloatType, MathUtils, Matrix4, PerspectiveCamera, Vector2 } from "three";
import type { Box2, Camera, Material, Scene } from "three";
import type { WebGPURenderer } from "three/webgpu";

import { ratioWhileMoving } from "../../../lib/pixel-budget.ts";
import { createSmoothTarget } from "../effects/light-target.ts";
import { MirrorMaterial } from "../mirror-material.ts";
import { showRelief } from "../relief/relief-shown.ts";
import { RoomGlassMaterial } from "../room-glass-material.ts";
import { RoomMirrorMaterial } from "../room-mirror-material.ts";
import { blurSun } from "../sun/sun-softness.ts";
import { aimMirror } from "./aim-mirror.ts";
import type { Pane } from "./panes.ts";
import type { RoomInFloor } from "./room-in-floor.ts";
import { createRoomOnWall } from "./room-on-wall.ts";
import { WallShaders } from "./wall-shaders.ts";
import type { WallInView } from "./walls-in-view.ts";
import { drawWithout } from "./without.ts";

type Shown = { pane: Pane; before: Material; during: Material };
export type Shot = { renderer: WebGPURenderer; scene: Scene; camera: Camera };

const NO_MARGIN = 1;
const SPARE_PIXELS = 2;

export class WallReflection {
  private readonly target = createSmoothTarget({ type: HalfFloatType });
  private readonly room = createRoomOnWall(this.target.texture);
  private readonly silver = new RoomMirrorMaterial(this.room);
  private readonly glass = new RoomGlassMaterial(this.room);
  private readonly shaders = new WallShaders([this.silver, this.glass]);
  private readonly lens = new PerspectiveCamera();
  private readonly size = new Vector2();
  private readonly floors: RoomInFloor;
  private shown: Shown[] = [];
  private hasBuffers = false;

  constructor(floors: RoomInFloor) {
    this.floors = floors;
    this.lens.matrixAutoUpdate = false;
    this.lens.matrixWorldAutoUpdate = false;
  }

  prepare(shot: Shot, panes: Pane[]): void {
    if (!this.hasBuffers) {
      this.hasBuffers = true;
      this.fitTo(shot.renderer);
      this.takePicture(shot, shot.camera);
    }
    this.shaders.prepare(shot, () => this.withoutReflections(panes));
  }

  draw(shot: Shot, { plane, panes, bounds }: WallInView, share: number): void {
    this.showOn(panes);
    aimMirror(this.lens, shot.camera, { plane, margin: NO_MARGIN }, this.room.toPicture.value);
    this.fitTo(shot.renderer);
    this.cropTo(bounds, this.useCorner(share));
    drawWithout(panes, () => this.takePicture(shot, this.lens));
  }

  blend(strength: number, darkness: number): void {
    this.room.strength.value = strength;
    this.room.darkness.value = darkness;
  }

  showOn(panes: Pane[]): void {
    for (const { pane, before, during } of this.shown.filter((shown) => !panes.includes(shown.pane))) {
      if (pane.material === during) {
        pane.material = before;
      }
    }
    this.shown = panes.map((pane) => {
      const already = this.shown.find((shown) => shown.pane === pane && shown.during === pane.material);
      return already ?? this.replaceOn(pane);
    });
  }

  dispose(): void {
    this.showOn([]);
    this.target.dispose();
    this.shaders.dispose();
  }

  private withoutReflections(panes: Pane[]): Pane[] {
    return panes.map((pane) => {
      const copy = pane.clone(false);
      copy.material = this.shown.find((shown) => shown.pane === pane)?.before ?? pane.material;
      return copy;
    });
  }

  private replaceOn(pane: Pane): Shown {
    const before = pane.material;
    const during = before instanceof MirrorMaterial ? this.silver : this.glass;
    pane.material = during;
    return { pane, before, during };
  }

  private fitTo(renderer: WebGPURenderer): void {
    const { width, height } = renderer.getSize(this.size);
    const ratio = ratioWhileMoving({ width, height }, renderer.getPixelRatio());
    this.target.setSize(Math.floor(width * ratio), Math.floor(height * ratio));
  }

  private useCorner(share: number): Vector2 {
    const { target, room } = this;
    const { width, height } = target;
    const corner = new Vector2(width, height).multiplyScalar(share).floor();
    target.viewport.set(0, 0, corner.x, corner.y);
    room.toPicture.value.premultiply(new Matrix4().makeScale(corner.x / width, corner.y / height, 1));
    return corner;
  }

  private cropTo({ min, max }: Box2, { x: width, y: height }: Vector2): void {
    const { target } = this;
    const left = toPixel(min.x, width, -SPARE_PIXELS);
    const top = toPixel(min.y, height, -SPARE_PIXELS);
    const right = toPixel(max.x, width, SPARE_PIXELS);
    const bottom = toPixel(max.y, height, SPARE_PIXELS);
    target.scissorTest = true;
    target.scissor.set(left, top, right - left, bottom - top);
  }

  private takePicture({ renderer, scene }: Shot, camera: Camera): void {
    const target = renderer.getRenderTarget();
    const { isSeen } = this.floors;
    const wasSeen = isSeen.value;
    try {
      isSeen.value = false;
      blurSun({ isSoft: false });
      showRelief(false);
      renderer.setRenderTarget(this.target);
      renderer.render(scene, camera);
    } finally {
      isSeen.value = wasSeen;
      renderer.setRenderTarget(target);
    }
  }
}

function toPixel(at: number, size: number, spare: number): number {
  return MathUtils.clamp(Math.round((0.5 + at / 2) * size) + spare, 0, size);
}
