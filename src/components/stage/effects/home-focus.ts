import { HalfFloatType, LinearFilter, NearestFilter, RenderTarget, Vector2 } from "three";
import type { MagnificationTextureFilter } from "three";
import { float, Fn as shader, If as when, screenUV, texture, uniform } from "three/tsl";
import type { Node, WebGPURenderer } from "three/webgpu";

import { blurBehind, blurInFront, measureBlur } from "./blur-shaders.ts";
import type { BlurLens } from "./blur-shaders.ts";
import type { Focus } from "./focus.ts";
import type { Lens } from "./lens.ts";
import { halfSize, PictureStep } from "./picture-step.ts";

type Step = { step: PictureStep; into: RenderTarget };

export class HomeFocus {
  private readonly lens: BlurLens;
  private readonly isOn = uniform(false);
  private readonly behind = createHalfPicture();
  private readonly inFront = createHalfPicture();
  private readonly targets: RenderTarget[];
  private readonly steps: Step[];

  constructor(lens: Lens, sharp: Node<"vec3">) {
    const { behind, inFront } = this;
    const measured = createHalfPicture(NearestFilter);
    this.lens = { ...lens, sharpness: uniform(new Vector2()), strength: uniform(0), mostBlur: uniform(0) };
    this.targets = [measured, behind, inFront];
    this.steps = [
      { step: new PictureStep(measureBlur(this.lens, sharp)), into: measured },
      { step: new PictureStep(blurBehind(this.lens, texture(measured.texture))), into: behind },
      { step: new PictureStep(blurInFront(this.lens, texture(measured.texture))), into: inFront },
    ];
  }

  blur(sharp: Node<"vec3">): Node<"vec3"> {
    const [behind, inFront] = [texture(this.behind.texture), texture(this.inFront.texture)];
    return shader(() => {
      const seen = sharp.toVar();
      when(this.isOn, () => {
        const further = behind.sample(screenUV).level(float(0)).toVar();
        const nearer = inFront.sample(screenUV).level(float(0)).toVar();
        seen.assign(seen.add(further.rgb).div(further.a.add(1)));
        seen.assign(seen.mul(nearer.a.oneMinus()).add(nearer.rgb));
      });
      return seen;
    })();
  }

  draw(renderer: WebGPURenderer, focus: Focus | null): void {
    this.isOn.value = focus !== null;
    if (focus === null) {
      return;
    }
    const { sharpness, strength, mostBlur, view } = this.lens;
    sharpness.value.set(1 / focus.nearest, 1 / focus.furthest);
    mostBlur.value = focus.mostBlur;
    strength.value = focus.aperture / (4 * view.value.x * focus.mostBlur);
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

function createHalfPicture(filter: MagnificationTextureFilter = LinearFilter): RenderTarget {
  return new RenderTarget(1, 1, { type: HalfFloatType, depthBuffer: false, minFilter: filter, magFilter: filter });
}
