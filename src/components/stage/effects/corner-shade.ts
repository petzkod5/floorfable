import { HalfFloatType, RedFormat, RenderTarget, RGFormat } from "three";
import { texture, uniform } from "three/tsl";
import type { Node, WebGPURenderer } from "three/webgpu";

import { itemAt } from "../../../lib/item-at.ts";
import { cornerShare } from "../indoor-light/light-atlas.ts";
import type { Lens } from "./lens.ts";
import { findOcclusion, halveView, lightInCorners, smoothOcclusion } from "./occlusion-shaders.ts";
import { halfSize, PictureStep } from "./picture-step.ts";

export type Shade = { radius: number; strength: number; samples: number };
type Step = { step: PictureStep; into: RenderTarget };

const FALLOFF = 0.1;
const ACROSS = { x: 1, y: 0 };
const DOWN = { x: 0, y: 1 };

export class CornerShade {
  private readonly lens: Lens;
  private readonly strength: number;
  private readonly sample = uniform(0);
  private readonly shade = createShadeTarget();
  private readonly targets: RenderTarget[];
  private readonly steps: Step[];

  constructor(lens: Lens, { radius, strength, samples }: Shade) {
    const half = createHalfTarget();
    const { shade } = this;
    const spare = createShadeTarget();
    const [facing, ahead] = [itemAt(half.textures, 0), itemAt(half.textures, 1)];
    const nearby = {
      ...lens,
      halfAhead: texture(ahead),
      facing: texture(facing),
      falloff: radius * FALLOFF,
      sample: this.sample,
    };
    this.targets = [half, shade, spare];
    this.lens = lens;
    this.strength = strength;
    this.steps = [
      { step: new PictureStep(null, { outputs: halveView(lens) }), into: half },
      { step: new PictureStep(findOcclusion(nearby, radius, samples)), into: shade },
      { step: new PictureStep(smoothOcclusion(nearby, texture(shade.texture), ACROSS)), into: spare },
      { step: new PictureStep(smoothOcclusion(nearby, texture(spare.texture), DOWN)), into: shade },
    ];
  }

  light(): Node<"float"> {
    return lightInCorners(this.lens, texture(this.shade.texture), cornerShare.mul(this.strength));
  }

  draw(renderer: WebGPURenderer, sample: number): void {
    this.sample.value = sample;
    for (const { step, into } of this.steps) {
      step.draw(renderer, into);
    }
  }

  setSize(width: number, height: number): void {
    for (const target of this.targets) {
      target.setSize(halfSize(width), halfSize(height));
    }
  }

  dispose(): void {
    for (const part of [...this.targets, ...this.steps.map(({ step }) => step)]) {
      part.dispose();
    }
  }
}

function createShadeTarget(): RenderTarget {
  return new RenderTarget(1, 1, { depthBuffer: false, format: RGFormat, type: HalfFloatType });
}

function createHalfTarget(): RenderTarget {
  const target = new RenderTarget(1, 1, { depthBuffer: false, count: 2 });
  const [facing, ahead] = [itemAt(target.textures, 0), itemAt(target.textures, 1)];
  facing.name = "facing";
  ahead.name = "ahead";
  ahead.format = RedFormat;
  ahead.type = HalfFloatType;
  return target;
}
