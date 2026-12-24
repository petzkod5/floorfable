import { BlendFunction, Effect, EffectAttribute } from "postprocessing";
import {
  AlwaysDepth,
  DepthTexture,
  HalfFloatType,
  MathUtils,
  RGFormat,
  Uniform,
  UnsignedIntType,
  Vector2,
  WebGLRenderTarget,
} from "three";
import type { Material, PerspectiveCamera, Texture, WebGLRenderer } from "three";

import { DARKEN_CORNERS, FIND_OCCLUSION, HALVE_DEPTH, SMOOTH_OCCLUSION } from "./occlusion-shaders.ts";
import { createPictureStep, halfSize } from "./picture-step.ts";

export type Shade = { radius: number; strength: number; samples: number };

const FALLOFF = 0.1;
const ACROSS = new Vector2(1, 0);
const UPWARDS = new Vector2(0, 1);

export class CornerShade extends Effect {
  private readonly lens: PerspectiveCamera;
  private readonly depthBuffer = new Uniform<Texture | null>(null);
  private readonly view = new Uniform(new Vector2());
  private readonly range = new Uniform(new Vector2());
  private readonly along = new Uniform(ACROSS);
  private readonly half = new WebGLRenderTarget(1, 1, { depthTexture: new DepthTexture(1, 1, UnsignedIntType) });
  private readonly shade = createShadeTarget();
  private readonly spare = createShadeTarget();
  private readonly halve;
  private readonly find;
  private readonly smooth;

  constructor(lens: PerspectiveCamera, { radius, strength, samples }: Shade) {
    super("CornerShade", DARKEN_CORNERS, { attributes: EffectAttribute.DEPTH, blendFunction: BlendFunction.SRC });
    this.lens = lens;
    this.uniforms.set("occlusion", new Uniform(this.shade.texture));
    this.uniforms.set("strength", new Uniform(strength));
    const { depthBuffer, view, range, along, half } = this;
    const places = { depthBuffer, view, range };
    const nearby = {
      ...places,
      halfDepth: new Uniform(half.depthTexture),
      facing: new Uniform(half.texture),
      falloff: new Uniform(radius * FALLOFF),
    };
    this.halve = createPictureStep(HALVE_DEPTH, places).pass;
    replaceDepth(this.halve.fullscreenMaterial);
    const count = `#define SAMPLES ${samples}\n`;
    this.find = createPictureStep(count + FIND_OCCLUSION, { ...nearby, radius: new Uniform(radius) }).pass;
    this.smooth = createPictureStep(SMOOTH_OCCLUSION, { ...nearby, along }).pass;
  }

  override setDepthTexture(depth: Texture): void {
    this.depthBuffer.value = depth;
  }

  override update(renderer: WebGLRenderer): void {
    const { lens, half, shade, spare } = this;
    const halfHeight = Math.tan(MathUtils.degToRad(lens.fov) / 2);
    this.view.value.set(halfHeight * lens.aspect, halfHeight);
    this.range.value.set(lens.near, lens.far);
    this.halve.render(renderer, null, half);
    this.find.render(renderer, null, shade);
    this.along.value = ACROSS;
    this.smooth.render(renderer, shade, spare);
    this.along.value = UPWARDS;
    this.smooth.render(renderer, spare, shade);
  }

  override setSize(width: number, height: number): void {
    for (const target of [this.half, this.shade, this.spare]) {
      target.setSize(halfSize(width), halfSize(height));
    }
  }
}

function createShadeTarget(): WebGLRenderTarget {
  return new WebGLRenderTarget(1, 1, { depthBuffer: false, format: RGFormat, type: HalfFloatType });
}

function replaceDepth(material: Material): void {
  material.depthTest = true;
  material.depthWrite = true;
  material.depthFunc = AlwaysDepth;
}
