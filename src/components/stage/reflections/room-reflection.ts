import {
  DepthTexture,
  HalfFloatType,
  LinearMipmapLinearFilter,
  Matrix4,
  PerspectiveCamera,
  Plane,
  RenderTarget,
  UnsignedIntType,
  Vector2,
  Vector3,
} from "three";
import type { Camera, Scene } from "three";
import { texture, uniform } from "three/tsl";
import type { WebGPURenderer } from "three/webgpu";

import { ratioWhileMoving } from "../../../lib/pixel-budget.ts";
import { halfSize, PictureStep } from "../effects/picture-step.ts";
import { showRelief } from "../relief/relief-shown.ts";
import { blurSun } from "../sun/sun-softness.ts";
import { aimMirror, fromPicture } from "./aim-mirror.ts";
import type { RoomInFloor } from "./room-in-floor.ts";
import { softenRoom } from "./soften-shader.ts";
import { drawWithoutGround } from "./underfoot.ts";

const LOWEST_EYE = 0.01;
const FLOOR = { plane: new Plane(new Vector3(0, 1, 0)), margin: 1.15 };

export class RoomReflection {
  private readonly room: RoomInFloor;
  private readonly mirror = new PerspectiveCamera();
  private readonly size = new Vector2();
  private readonly eye = new Vector3();
  private readonly fromPicture = uniform(new Matrix4());
  private readonly eyeHeight = uniform(1);
  private readonly depth = new DepthTexture(1, 1, UnsignedIntType);
  private readonly sharp = new RenderTarget(1, 1, { type: HalfFloatType, depthTexture: this.depth });
  private readonly soft = new RenderTarget(1, 1, {
    type: HalfFloatType,
    depthBuffer: false,
    generateMipmaps: true,
    minFilter: LinearMipmapLinearFilter,
  });
  private readonly soften;

  constructor(room: RoomInFloor) {
    this.room = room;
    this.mirror.matrixAutoUpdate = false;
    this.mirror.matrixWorldAutoUpdate = false;
    this.soften = new PictureStep(
      softenRoom({
        color: texture(this.sharp.texture),
        depth: texture(this.depth),
        fromPicture: this.fromPicture,
        eyeHeight: this.eyeHeight,
        mirror: room,
      }),
    );
  }

  show(): void {
    this.room.picture.value = this.soft.texture;
  }

  draw(renderer: WebGPURenderer, scene: Scene, camera: Camera, indoors: number): void {
    camera.updateMatrixWorld();
    const { y: eyeHeight } = this.eye.setFromMatrixPosition(camera.matrixWorld);
    if (eyeHeight <= LOWEST_EYE) {
      return;
    }
    const { mirror, room } = this;
    aimMirror(mirror, camera, FLOOR, room.toPicture.value);
    this.fromPicture.value.copy(fromPicture(mirror));
    this.eyeHeight.value = eyeHeight;
    room.indoors.value = indoors;
    this.fitTo(renderer);
    scene.updateMatrixWorld();
    drawWithoutGround(scene, () => this.takePicture(renderer, scene));
  }

  dispose(): void {
    this.sharp.dispose();
    this.soft.dispose();
    this.soften.dispose();
  }

  private fitTo(renderer: WebGPURenderer): void {
    const { width, height } = renderer.getSize(this.size);
    const ratio = ratioWhileMoving({ width, height }, renderer.getPixelRatio());
    const size = [halfSize(width * ratio), halfSize(height * ratio)] as const;
    this.sharp.setSize(...size);
    this.soft.setSize(...size);
    this.room.size.value.set(...size);
  }

  private takePicture(renderer: WebGPURenderer, scene: Scene): void {
    const target = renderer.getRenderTarget();
    try {
      blurSun({ isSoft: false });
      showRelief(false);
      renderer.setRenderTarget(this.sharp);
      renderer.render(scene, this.mirror);
      this.soften.draw(renderer, this.soft);
    } finally {
      renderer.setRenderTarget(target);
    }
  }
}
