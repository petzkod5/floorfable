import { RedFormat, RenderTarget, Vector3 } from "three";
import type { PerspectiveCamera } from "three";
import {
  clamp,
  float,
  Fn as shader,
  If as when,
  length,
  max,
  min,
  screenUV,
  smoothstep,
  texture,
  uniform,
  vec2,
  vec4,
} from "three/tsl";
import type { Node, TextureNode, WebGPURenderer } from "three/webgpu";

import { aheadOf, lastOf, load, placeAt, thisPixel } from "./lens.ts";
import type { Lens, Pixel } from "./lens.ts";
import { halfSize, PictureStep } from "./picture-step.ts";

const TAPS = 24;
const GOLDEN_ANGLE = 2.399963;
const FURTHEST = 0.003;
const NEIGHBOURS = [-1, 2].flatMap((x) => [-1, 2].map((y) => ({ x, y })));

export class HomeFocus {
  private readonly lens: Lens;
  private readonly amount = new RenderTarget(1, 1, { depthBuffer: false, format: RedFormat });
  private readonly focus = uniform(new Vector3());
  private readonly isOn = uniform(false);
  private readonly measure: PictureStep;

  constructor(lens: Lens) {
    this.lens = lens;
    this.measure = new PictureStep(this.measureBlur());
  }

  blur(sharp: Node<"vec3">, picture: TextureNode): Node<"vec3"> {
    const { view } = this.lens;
    const amount = texture(this.amount.texture);
    return shader(() => {
      const seen = vec4(sharp, 1).toVar();
      const blurred = amount.sample(screenUV).level(float(0)).r.toVar();
      when(this.isOn.and(blurred.greaterThan(0)), () => {
        const reach = vec2(1, view.x.div(view.y)).mul(blurred).mul(FURTHEST).toVar();
        for (let tap = 1; tap <= TAPS; tap++) {
          const away = Math.sqrt(tap / TAPS);
          const turn = tap * GOLDEN_ANGLE;
          const at = screenUV.add(reach.mul(vec2(Math.cos(turn) * away, Math.sin(turn) * away))).toVar();
          const share = amount.sample(at).level(float(0)).r;
          seen.addAssign(vec4(picture.sample(at).level(float(0)).rgb, 1).mul(share));
        }
      });
      return seen.rgb.div(seen.a);
    })();
  }

  draw(renderer: WebGPURenderer, camera: PerspectiveCamera, homeRadius: number | null): void {
    this.isOn.value = homeRadius !== null;
    if (homeRadius === null) {
      return;
    }
    const away = camera.position.length();
    this.focus.value.set(away - homeRadius, away + homeRadius, homeRadius * 3);
    this.measure.draw(renderer, this.amount);
  }

  setSize(width: number, height: number): void {
    this.amount.setSize(halfSize(width), halfSize(height));
  }

  dispose(): void {
    this.amount.dispose();
    this.measure.dispose();
  }

  private measureBlur(): Node<"vec4"> {
    const { lens, focus } = this;
    const blurAt = (pixel: Pixel): Node<"float"> => {
      const near = clamp(pixel, vec2(0), lastOf(lens)).toVar();
      const ahead = aheadOf(lens, load(lens.depth, near).r);
      const away = length(placeAt(lens, near, ahead)).toVar();
      return smoothstep(float(0), focus.z, max(focus.x.sub(away), away.sub(focus.y)));
    };
    return shader(() => {
      const corner = thisPixel().mul(2).toVar();
      const amount = blurAt(corner.add(1)).toVar();
      for (const { x, y } of NEIGHBOURS) {
        const beside = corner.add(vec2(x, y));
        amount.assign(min(amount, blurAt(beside)));
      }
      return vec4(amount, 0, 0, 1);
    })();
  }
}
