import { dot, float, Fn as shader, min, screenUV, select, smoothstep, texture, uv, vec3, vec4 } from "three/tsl";
import type { Node, TextureNode, WebGPURenderer } from "three/webgpu";

import { lastOf, load, thisPixel } from "./lens.ts";
import type { Lens } from "./lens.ts";
import { halfSize, PictureStep } from "./picture-step.ts";
import { createLightPicture, SoftBlur } from "./soft-blur.ts";

const STRENGTH = 0.8;

export class WindowGlow {
  readonly light: Node<"vec3">;
  private readonly bright = createLightPicture();
  private readonly soft = new SoftBlur(this.bright);
  private readonly pick: PictureStep;

  constructor(lens: Lens, picture: TextureNode) {
    this.pick = new PictureStep(pickBrightWindows(lens, picture));
    this.light = texture(this.soft.picture.texture, screenUV).rgb.mul(STRENGTH);
  }

  draw(renderer: WebGPURenderer): void {
    this.pick.draw(renderer, this.bright);
    this.soft.draw(renderer);
  }

  setSize(width: number, height: number): void {
    this.bright.setSize(halfSize(width), halfSize(height));
    this.soft.setSize(halfSize(width), halfSize(height));
  }

  dispose(): void {
    for (const part of [this.bright, this.soft, this.pick]) {
      part.dispose();
    }
  }
}

function pickBrightWindows(lens: Lens, picture: TextureNode): Node<"vec4"> {
  return shader(() => {
    const color = picture.sample(uv()).toVar();
    const brightness = dot(color.rgb, vec3(0.2126, 0.7152, 0.0722)).toVar();
    const pixel = min(thisPixel().mul(2).add(1), lastOf(lens));
    const isSky = load(lens.depth, pixel).r.greaterThanEqual(1);
    const glow = select(isSky, smoothstep(0.24, 0.58, brightness), smoothstep(1.1, 2, brightness));
    const glass = float(1).sub(color.a);
    return vec4(color.rgb.mul(glass).mul(glow), 1);
  })();
}
