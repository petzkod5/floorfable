import type { Vector2 } from "three";
import {
  abs,
  clamp,
  float,
  Fn as shader,
  If as when,
  max,
  min,
  screenUV,
  select,
  smoothstep,
  vec2,
  vec4,
} from "three/tsl";
import type { Node, TextureNode, UniformNode } from "three/webgpu";

import { aheadOf, lastOf, load, thisPixel } from "./lens.ts";
import type { Lens, Pixel } from "./lens.ts";

export type BlurLens = Lens & {
  sharpness: UniformNode<"vec2", Vector2>;
  strength: UniformNode<"float", number>;
  mostBlur: UniformNode<"float", number>;
};

const TAPS = 24;
const GOLDEN_ANGLE = 2.399963;
const NEIGHBOURS = [-1, 2].flatMap((x) => [-1, 2].map((y) => ({ x, y })));
const SOFT_EDGE = 0.25;
const NOTICEABLE = 0.25;

export function measureBlur(lens: BlurLens, sharp: Node<"vec3">): Node<"vec4"> {
  return shader(() => {
    const corner = thisPixel().mul(2).toVar();
    const amount = blurAt(lens, corner.add(1)).toVar();
    when(amount.greaterThan(0), () => {
      for (const { x, y } of NEIGHBOURS) {
        const beside = blurAt(lens, corner.add(vec2(x, y))).toVar();
        amount.assign(min(amount, select(beside.lessThan(0), float(1), beside)));
      }
    });
    return vec4(sharp, amount);
  })();
}

function blurAt(lens: BlurLens, pixel: Pixel): Node<"float"> {
  const { depth, sharpness, strength } = lens;
  const near = clamp(pixel, vec2(0), lastOf(lens));
  const closeness = float(1)
    .div(aheadOf(lens, load(depth, near).r))
    .toVar();
  const nearer = closeness.sub(sharpness.x).toVar();
  const further = sharpness.y.sub(closeness);
  const amount = smoothstep(0, 1, max(nearer, further).mul(strength)).toVar();
  return select(nearer.greaterThan(0), amount.negate(), amount);
}

export function blurBehind(lens: BlurLens, measured: TextureNode): Node<"vec4"> {
  return shader(() => {
    const own = measured.sample(screenUV).level(float(0)).a.toVar();
    const sum = vec4(0).toVar();
    when(own.notEqual(0), () => {
      const reach = widestOf(lens).mul(abs(own)).toVar();
      const uncovered = noticeable(own.negate()).toVar();
      for (let tap = 1; tap <= TAPS; tap++) {
        const seen = tapAt(measured, reach, { tap, away: Math.sqrt(tap / TAPS) });
        const shownBehind = uncovered.mul(noticeable(seen.a.negate()).oneMinus());
        const share = select(own.greaterThan(0), max(seen.a, 0), shownBehind);
        sum.addAssign(vec4(seen.rgb, 1).mul(share));
      }
    });
    return sum;
  })();
}

export function blurInFront(lens: BlurLens, measured: TextureNode): Node<"vec4"> {
  return shader(() => {
    const reach = widestOf(lens).toVar();
    const sum = vec4(0).toVar();
    for (let tap = 0; tap < TAPS; tap++) {
      const away = Math.sqrt((tap + 0.5) / TAPS);
      const seen = tapAt(measured, reach, { tap, away });
      const blurred = max(seen.a.negate(), 0).toVar();
      const arrives = clamp(blurred.sub(away).div(SOFT_EDGE).add(1), 0, 1);
      const spread = blurred.add(SOFT_EDGE / 2);
      const share = arrives.mul(noticeable(blurred)).div(min(spread.mul(spread), 1));
      sum.addAssign(vec4(seen.rgb, 1).mul(share));
    }
    const covered = min(sum.a.div(TAPS), 1).toVar();
    return vec4(sum.rgb.div(max(sum.a, 0.0001)).mul(covered), covered);
  })();
}

function noticeable(blurred: Node<"float">): Node<"float"> {
  return smoothstep(0, NOTICEABLE, blurred);
}

function widestOf({ view, mostBlur }: BlurLens): Node<"vec2"> {
  return vec2(1, view.x.div(view.y)).mul(mostBlur);
}

function tapAt(measured: TextureNode, reach: Node<"vec2">, { tap, away }: { tap: number; away: number }): Node<"vec4"> {
  const turn = tap * GOLDEN_ANGLE;
  const at = screenUV.add(reach.mul(vec2(Math.cos(turn) * away, Math.sin(turn) * away)));
  return measured.sample(at).level(float(0)).toVar();
}
