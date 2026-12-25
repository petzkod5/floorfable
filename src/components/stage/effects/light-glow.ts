import { clamp, dot, Fn as shader, max, min, mix, screenUV, select, texture, uniform, uv, vec3, vec4 } from "three/tsl";
import type { Node, TextureNode, WebGPURenderer } from "three/webgpu";

import { isSkyDepth } from "../sky/sky-depth.ts";
import { exposure } from "./film-color.ts";
import { lastOf, load, thisPixel } from "./lens.ts";
import type { Lens } from "./lens.ts";
import { halfSize, PictureStep } from "./picture-step.ts";
import { createLightPicture, SoftBlur } from "./soft-blur.ts";

type Limit = { at: number; softness: number };

const STRENGTH = 1.1;
const SHARE_REPLACED = 0.4;
const SKY: Limit = { at: 0.15, softness: 0.1 };
const THROUGH_GLASS: Limit = { at: 1.4, softness: 0.3 };
const LAMP: Limit = { at: 0.3, softness: 0.2 };

export class LightGlow {
  private readonly openSky = uniform(0);
  private readonly bright = createLightPicture();
  private readonly soft = new SoftBlur(this.bright);
  private readonly pick: PictureStep;

  constructor(lens: Lens, picture: TextureNode) {
    this.pick = new PictureStep(pickLights(lens, picture, this.openSky));
  }

  over(light: Node<"vec3">): Node<"vec3"> {
    const glow = texture(this.soft.picture.texture, screenUV);
    return shader(() => {
      const plain = light.toVar();
      const added = max(glow.rgb.sub(plain.mul(glow.a).mul(SHARE_REPLACED)), 0);
      return plain.add(added.mul(STRENGTH));
    })();
  }

  draw(renderer: WebGPURenderer, openSky: number): void {
    this.openSky.value = openSky;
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

function pickLights(lens: Lens, picture: TextureNode, openSky: Node<"float">): Node<"vec4"> {
  return shader(() => {
    const color = picture.sample(uv()).toVar();
    const seen = brightnessOf(color.rgb).mul(exposure).toVar();
    const pixel = min(thisPixel().mul(2).add(1), lastOf(lens));
    const isSky = isSkyDepth(load(lens.depth, pixel).r);
    const glass = clamp(color.a.oneMinus(), 0, 1).toVar();
    const lamp = clamp(color.a.sub(1), 0, 1);
    const sky = mix(glass, 1, openSky).mul(shareAbove(seen, SKY));
    const other = glass.mul(shareAbove(seen, THROUGH_GLASS)).add(lamp.mul(shareAbove(seen, LAMP)));
    const share = select(isSky, sky, other).toVar();
    return vec4(color.rgb.mul(share), share);
  })();
}

function shareAbove(seen: Node<"float">, { at, softness }: Limit): Node<"float"> {
  const above = seen.sub(at);
  const eased = clamp(above.add(softness), 0, softness * 2);
  const bent = eased.mul(eased).div(softness * 4);
  return max(bent, above).div(max(seen, 0.001));
}

function brightnessOf(color: Node<"vec3">): Node<"float"> {
  return dot(color, vec3(0.2126, 0.7152, 0.0722));
}
