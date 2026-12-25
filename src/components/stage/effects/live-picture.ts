import { Vector2 } from "three";
import type { PerspectiveCamera, Scene } from "three";
import { screenUV, texture } from "three/tsl";
import type { Node, WebGPURenderer } from "three/webgpu";

import type { OcclusionLevel } from "../../../lib/quality.ts";
import { showRelief } from "../relief/relief-shown.ts";
import { blurSun } from "../sun/sun-softness.ts";
import { CornerShade } from "./corner-shade.ts";
import type { Shade } from "./corner-shade.ts";
import { filmed, onScreen } from "./film-color.ts";
import { FinishedPicture } from "./finished-picture.ts";
import type { Focus } from "./focus.ts";
import { HomeFocus } from "./home-focus.ts";
import { aimLens, createLens } from "./lens.ts";
import { LightGlow } from "./light-glow.ts";
import { createSmoothTargetWithDepth } from "./light-target.ts";

export type Looks = { isHigh: boolean; occlusion: OcclusionLevel };
export type Shot = {
  scene: Scene;
  camera: PerspectiveCamera;
  ratio: number;
  focus: Focus | null;
  openSky: number;
};

const SHADES: Record<OcclusionLevel, Shade | null> = {
  off: null,
  low: { radius: 0.9, strength: 2.4, samples: 12 },
  high: { radius: 1.2, strength: 3.2, samples: 24 },
};

export class LivePicture {
  readonly light: Node<"vec3">;
  private readonly renderer: WebGPURenderer;
  private readonly view = new Vector2();
  private readonly target;
  private readonly lens;
  private readonly corners: CornerShade | null;
  private readonly focus: HomeFocus | null;
  private readonly glow: LightGlow | null;
  private readonly shaded: Node<"vec3">;
  private readonly finish: FinishedPicture;

  constructor(renderer: WebGPURenderer, { isHigh, occlusion }: Looks) {
    this.renderer = renderer;
    const { target, depth } = createSmoothTargetWithDepth();
    this.target = target;
    this.lens = createLens(texture(depth));
    const shade = SHADES[occlusion];
    this.corners = shade && new CornerShade(this.lens, shade);
    this.shaded = this.shadeCorners();
    this.focus = isHigh ? new HomeFocus(this.lens, this.shaded) : null;
    this.glow = isHigh ? new LightGlow(this.lens, texture(target.texture)) : null;
    this.light = this.gatherLight();
    this.finish = new FinishedPicture(renderer, onScreen(filmed(this.light)));
  }

  draw(shot: Shot): void {
    this.drawLight(shot);
    this.finish.draw();
  }

  drawLight({ scene, camera, ratio, focus: focusOn, openSky }: Shot, sample = 0): void {
    const { renderer, corners, focus, glow } = this;
    this.fitTo(ratio);
    aimLens(this.lens, camera);
    blurSun({ isSoft: true, sample });
    showRelief(true);
    renderer.setRenderTarget(this.target);
    renderer.render(scene, camera);
    corners?.draw(renderer, sample);
    focus?.draw(renderer, focusOn);
    glow?.draw(renderer, openSky);
  }

  dispose(): void {
    for (const part of [this.target, this.corners, this.focus, this.glow, this.finish]) {
      part?.dispose();
    }
  }

  private gatherLight(): Node<"vec3"> {
    const { shaded, focus, glow } = this;
    const focused = focus ? focus.blur(shaded) : shaded;
    return glow ? glow.over(focused) : focused;
  }

  private shadeCorners(): Node<"vec3"> {
    const plain = texture(this.target.texture, screenUV).rgb;
    return this.corners ? plain.mul(this.corners.light()) : plain;
  }

  private fitTo(ratio: number): void {
    const { width, height } = this.renderer.getSize(this.view);
    const size = [Math.floor(width * ratio), Math.floor(height * ratio)] as const;
    this.lens.size.value.set(...size);
    for (const part of [this.target, this.corners, this.focus, this.glow]) {
      part?.setSize(...size);
    }
  }
}
