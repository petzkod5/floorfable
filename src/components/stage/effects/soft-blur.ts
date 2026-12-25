import { HalfFloatType, RenderTarget, Vector2 } from "three";
import { all, clamp, float, Fn as shader, max, mix, select, texture, uniform, uv, vec2, vec4 } from "three/tsl";
import type { Node, TextureNode, UniformNode, WebGPURenderer } from "three/webgpu";

import { itemAt } from "../../../lib/item-at.ts";
import { halfSize, PictureStep } from "./picture-step.ts";

type Tap = { x: number; y: number; share: number };
type Input = { picture: TextureNode; dot: UniformNode<"vec2", Vector2> };
type Step = { step: PictureStep; into: RenderTarget; from: RenderTarget; dot: UniformNode<"vec2", Vector2> };

const LEVELS = 7;
const SPREAD = 0.85;
const CALM = 0.25;
const INNER = 0.125;
const OUTER = 0.05556;
const SMALLER: Tap[] = [
  ...grid([-1, 1]).map((tap) => ({ ...tap, share: INNER })),
  ...grid([-2, 0, 2]).map((tap) => ({ ...tap, share: OUTER })),
];
const LARGER: Tap[] = grid([-1, 0, 1]).map(({ x, y }) => ({ x, y, share: 0.25 / 2 ** (Math.abs(x) + Math.abs(y)) }));

export class SoftBlur {
  readonly picture: RenderTarget;
  private readonly smaller: RenderTarget[];
  private readonly larger: RenderTarget[];
  private readonly steps: Step[];

  constructor(sharp: RenderTarget) {
    this.smaller = Array.from({ length: LEVELS }, createLightPicture);
    this.larger = Array.from({ length: LEVELS - 1 }, createLightPicture);
    this.picture = itemAt(this.larger, 0);
    this.steps = [
      ...this.smaller.map((into, level) =>
        level === 0 ? shrinkSteadily(sharp, into) : shrink(itemAt(this.smaller, level - 1), into),
      ),
      ...this.larger
        .map((into, level) => {
          const from = itemAt([...this.larger, itemAt(this.smaller, LEVELS - 1)], level + 1);
          return grow({ from, into, detail: itemAt(this.smaller, level) });
        })
        .toReversed(),
    ];
  }

  draw(renderer: WebGPURenderer): void {
    for (const { step, into, from, dot } of this.steps) {
      dot.value.set(1 / from.width, 1 / from.height);
      step.draw(renderer, into);
    }
  }

  setSize(width: number, height: number): void {
    const size = [width, height] as const;
    let [across, down] = size;
    for (const [level, target] of this.smaller.entries()) {
      across = halfSize(across);
      down = halfSize(down);
      target.setSize(across, down);
      this.larger[level]?.setSize(across, down);
    }
  }

  dispose(): void {
    for (const part of [...this.smaller, ...this.larger, ...this.steps.map(({ step }) => step)]) {
      part.dispose();
    }
  }
}

export function createLightPicture(): RenderTarget {
  return new RenderTarget(1, 1, { type: HalfFloatType, depthBuffer: false });
}

function shrink(from: RenderTarget, into: RenderTarget): Step {
  const input = inputFrom(from);
  const color = shader(() => blend(input, SMALLER, (at) => select(isInside(at), float(1), float(0))))();
  return { step: new PictureStep(color), into, from, dot: input.dot };
}

function shrinkSteadily(from: RenderTarget, into: RenderTarget): Step {
  const input = inputFrom(from);
  const color = shader(() => {
    const sum = vec4(0).toVar();
    const total = float(0).toVar();
    for (const { x, y, share } of SMALLER) {
      const at = spotOf(input, { x, y });
      const seen = input.picture
        .sample(at)
        .mul(select(isInside(at), float(1), float(0)))
        .toVar();
      const weight = float(share)
        .div(max(seen.r, seen.g, seen.b).mul(CALM).add(1))
        .toVar();
      sum.addAssign(seen.mul(weight));
      total.addAssign(weight);
    }
    return sum.div(total);
  })();
  return { step: new PictureStep(color), into, from, dot: input.dot };
}

function grow({ from, into, detail }: { from: RenderTarget; into: RenderTarget; detail: RenderTarget }): Step {
  const input = inputFrom(from);
  const color = shader(() =>
    mix(
      texture(detail.texture, uv()),
      blend(input, LARGER, () => float(1)),
      SPREAD,
    ),
  )();
  return { step: new PictureStep(color), into, from, dot: input.dot };
}

function inputFrom({ texture: picture }: RenderTarget): Input {
  return { picture: texture(picture), dot: uniform(new Vector2()) };
}

function blend(input: Input, taps: Tap[], shown: (at: Node<"vec2">) => Node<"float">): Node<"vec4"> {
  const sum = vec4(0).toVar();
  for (const { x, y, share } of taps) {
    const at = spotOf(input, { x, y });
    sum.addAssign(input.picture.sample(at).mul(shown(at).mul(share)));
  }
  return sum;
}

function spotOf({ dot }: Input, { x, y }: { x: number; y: number }): Node<"vec2"> {
  return uv()
    .add(dot.mul(vec2(x, y)))
    .toVar();
}

function grid(steps: number[]): { x: number; y: number }[] {
  return steps.flatMap((x) => steps.map((y) => ({ x, y })));
}

function isInside(at: Node<"vec2">): Node<"bool"> {
  return all(at.equal(clamp(at, vec2(0), vec2(1))));
}
