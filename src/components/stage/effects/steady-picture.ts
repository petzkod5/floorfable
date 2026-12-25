import { HalfFloatType, NormalBlending, RenderTarget, Vector2 } from "three";
import type { PerspectiveCamera } from "three";
import { screenUV, texture, uniform, vec4 } from "three/tsl";
import type { WebGPURenderer } from "three/webgpu";

import { halton } from "../../../lib/halton.ts";
import { filmed, onScreen } from "./film-color.ts";
import { FinishedPicture } from "./finished-picture.ts";
import type { LivePicture, Shot } from "./live-picture.ts";
import { PictureStep } from "./picture-step.ts";

export class SteadyPicture {
  private readonly renderer: WebGPURenderer;
  private readonly live: LivePicture;
  private readonly size = new Vector2();
  private readonly average = new RenderTarget(1, 1, { type: HalfFloatType, depthBuffer: false });
  private readonly share = uniform(1);
  private readonly mixIn: PictureStep;
  private readonly finish: FinishedPicture;

  constructor(renderer: WebGPURenderer, live: LivePicture) {
    this.renderer = renderer;
    this.live = live;
    this.mixIn = new PictureStep(vec4(filmed(live.light), this.share), { blending: NormalBlending });
    this.finish = new FinishedPicture(renderer, onScreen(texture(this.average.texture, screenUV).rgb));
  }

  startFromLastFrame(): void {
    const { width, height } = this.renderer.getDrawingBufferSize(this.size);
    this.average.setSize(width, height);
    this.share.value = 1;
    this.mixIn.draw(this.renderer, this.average);
  }

  add(shot: Shot, sample: number): void {
    drawShifted(shot.camera, sample, this.size, () => this.live.drawLight(shot, sample));
    this.share.value = 1 / (sample + 1);
    this.mixIn.drawOver(this.renderer, this.average);
    this.finish.draw();
  }

  dispose(): void {
    for (const part of [this.average, this.mixIn, this.finish]) {
      part.dispose();
    }
  }
}

function drawShifted(camera: PerspectiveCamera, sample: number, { width, height }: Vector2, draw: () => void): void {
  const { aspect } = camera;
  const across = ((halton(sample, 2) - 0.5) / width) * aspect;
  const down = (halton(sample, 3) - 0.5) / height;
  try {
    camera.setViewOffset(aspect, 1, across, down, aspect, 1);
    draw();
  } finally {
    camera.clearViewOffset();
  }
}
