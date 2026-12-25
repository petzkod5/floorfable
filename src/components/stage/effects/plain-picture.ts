import { HalfFloatType, Vector2 } from "three";
import type { PerspectiveCamera, Scene } from "three";
import { min, screenUV, texture, uniform } from "three/tsl";
import type { WebGPURenderer } from "three/webgpu";

import { ratioWhileMoving } from "../../../lib/pixel-budget.ts";
import { showRelief } from "../relief/relief-shown.ts";
import { blurSun } from "../sun/sun-softness.ts";
import { filmed, onScreen } from "./film-color.ts";
import { FinishedPicture } from "./finished-picture.ts";
import { createSmoothTarget } from "./light-target.ts";

const LARGEST_STEP = 1;

export class PlainPicture {
  private readonly renderer: WebGPURenderer;
  private readonly size = new Vector2();
  private readonly corner = uniform(new Vector2(1, 1));
  private readonly edge = uniform(new Vector2(1, 1));
  private readonly target;
  private readonly finish: FinishedPicture;

  constructor(renderer: WebGPURenderer) {
    this.renderer = renderer;
    this.target = createSmoothTarget({ type: HalfFloatType });
    const light = texture(this.target.texture, min(screenUV.mul(this.corner), this.edge)).rgb;
    this.finish = new FinishedPicture(renderer, onScreen(filmed(light)));
  }

  draw(scene: Scene, camera: PerspectiveCamera, step: number): void {
    const { renderer, target } = this;
    this.useCornerFor(step);
    blurSun({ isSoft: false });
    showRelief(false);
    renderer.setRenderTarget(target);
    renderer.render(scene, camera);
    this.finish.draw();
  }

  dispose(): void {
    this.target.dispose();
    this.finish.dispose();
  }

  private useCornerFor(step: number): void {
    const { renderer, target } = this;
    const { width, height } = renderer.getSize(this.size);
    const sharpest = renderer.getPixelRatio();
    const largest = ratioWhileMoving({ width, height }, sharpest, LARGEST_STEP);
    const ratio = ratioWhileMoving({ width, height }, sharpest, step);
    const full = [Math.floor(width * largest), Math.floor(height * largest)] as const;
    const corner = [Math.floor(width * ratio), Math.floor(height * ratio)] as const;
    target.setSize(...full);
    target.viewport.set(0, 0, ...corner);
    target.scissor.set(0, 0, ...corner);
    target.scissorTest = true;
    this.corner.value.set(corner[0] / full[0], corner[1] / full[1]);
    this.edge.value.set((corner[0] - 0.5) / full[0], (corner[1] - 0.5) / full[1]);
  }
}
