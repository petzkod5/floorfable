import {
  abs,
  all,
  clamp,
  cos,
  cross,
  dot,
  exp,
  float,
  floor,
  Fn as shader,
  fract,
  If as when,
  max,
  min,
  mix,
  normalize,
  pow,
  screenUV,
  select,
  sin,
  smoothstep,
  vec2,
  vec3,
  vec4,
} from "three/tsl";
import type { Node, TextureNode, UniformNode } from "three/webgpu";

import { isSkyDepth } from "../sky/sky-depth.ts";
import { aheadOf, lastOf, load, placeAt, thisPixel } from "./lens.ts";
import type { Lens, Pixel, Place } from "./lens.ts";

export type HalfLens = Lens & {
  halfAhead: TextureNode;
  facing: TextureNode;
  falloff: number;
  sample: UniformNode<"float", number>;
};

type Corner = { center: Pixel; place: Place; up: Place; side: Place; front: Place; scatter: Node<"float"> };

const SAME_SURFACE = 0.002;
const EVENLY = { turn: 0.819173, lean: 0.671044, reach: 0.5497 };
const NEXT_SAMPLE = { turn: 0.754878, reach: 0.56984 };
const NOTHING_THERE = 0.999;
const REACH = 4;
const STEPS_ASIDE = [-4, -3, -2, -1, 1, 2, 3, 4];
const NEIGHBOURS = [0, 1].flatMap((x) => [0, 1].map((y) => ({ x, y })));

const lastHalfOf = ({ size }: Lens): Pixel => floor(size.add(1).div(2)).sub(1);

function facingAt({ facing }: HalfLens, pixel: Pixel): Place {
  return load(facing, pixel).xyz.mul(2).sub(1);
}

export function halveView(lens: Lens): { facing: Node; ahead: Node } {
  const aheadAt = (pixel: Pixel): Node<"float"> => aheadOf(lens, load(lens.depth, pixel).r);
  const placeOf = (pixel: Pixel): Place => placeAt(lens, pixel, aheadAt(pixel));
  const slopeAlong = (pixel: Pixel, way: Pixel, place: Place): Place => {
    const before = place.sub(placeOf(max(pixel.sub(way), vec2(0)))).toVar();
    const next = placeOf(min(pixel.add(way), lastOf(lens)));
    const after = next.sub(place).toVar();
    const isFirst = dot(pixel, way).lessThan(0.5);
    const isLast = dot(lastOf(lens).sub(pixel), way).lessThan(0.5);
    const isNearer = abs(before.z).lessThan(abs(after.z));
    return select(isLast.or(isNearer.and(isFirst.not())), before, after);
  };
  const here = (): Pixel => min(thisPixel().mul(2), lastOf(lens));
  const facing = shader(() => {
    const pixel = here().toVar();
    const place = placeOf(pixel).toVar();
    const upwards = slopeAlong(pixel, vec2(0, 1), place);
    const sideways = slopeAlong(pixel, vec2(1, 0), place);
    return vec4(normalize(cross(upwards, sideways)).mul(0.5).add(0.5), 1);
  })();
  return { facing, ahead: vec4(aheadAt(here()), 0, 0, 1) };
}

export function findOcclusion(lens: HalfLens, radius: number, samples: number): Node<"vec4"> {
  return shader(() => {
    const here = thisPixel().toVar();
    const ahead = load(lens.halfAhead, here).r.toVar();
    const light = float(1).toVar();
    when(isSomething(lens, ahead), () => {
      const corner = cornerAt({ lens, here, ahead, radius });
      const found = vec2(0).toVar();
      for (let index = 0; index < samples; index++) {
        const at = placeFrom(corner, index).toVar();
        found.addAssign(hiddenAt(lens, { at, center: corner.center, here, ahead }));
      }
      light.assign(found.x.div(max(found.y, 1)).oneMinus());
    });
    return vec4(light, ahead, 0, 1);
  })();
}

function isSomething({ range }: Lens, ahead: Node<"float">): Node<"bool"> {
  return ahead.lessThan(range.y.mul(NOTHING_THERE));
}

function cornerAt({
  lens,
  here,
  ahead,
  radius,
}: {
  lens: HalfLens;
  here: Pixel;
  ahead: Node<"float">;
  radius: number;
}): Corner {
  const up = facingAt(lens, here).toVar();
  const upright = select(abs(up.y).greaterThan(0.9), vec3(1, 0, 0), vec3(0, 1, 0));
  const side = normalize(cross(upright, up)).toVar();
  const front = cross(up, side).toVar();
  const { turn, reach } = scatterAt(lens, here);
  const [across, along] = [cos(turn).toVar(), sin(turn).toVar()];
  const turned = side.mul(across).add(front.mul(along));
  const aside = front.mul(across).sub(side.mul(along));
  const center = lens.size.mul(0.25).add(0.25).toVar();
  const inPixels = vec3(vec2(center.x, center.y.negate()).sub(vec2(0.25, -0.25)).div(lens.view), -1).toVar();
  return {
    center,
    place: placeAt(lens, here.mul(2), ahead).mul(inPixels).toVar(),
    up: up.mul(radius).mul(inPixels).toVar(),
    side: turned.mul(radius).mul(inPixels).toVar(),
    front: aside.mul(radius).mul(inPixels).toVar(),
    scatter: reach.toVar(),
  };
}

function placeFrom({ place, up, side, front, scatter }: Corner, index: number): Place {
  const angle = index * EVENLY.turn * Math.PI * 2;
  const lean = (0.5 + index * EVENLY.lean) % 1;
  const low = Math.sqrt(lean);
  const around = side.mul(Math.cos(angle) * low).add(front.mul(Math.sin(angle) * low));
  const reach = fract(scatter.add((index * EVENLY.reach) % 1));
  return place.add(around.add(up.mul(Math.sqrt(1 - lean))).mul(reach));
}

type Sample = { at: Place; center: Pixel; here: Pixel; ahead: Node<"float"> };

function hiddenAt(lens: HalfLens, { at, center, here, ahead }: Sample): Pixel {
  const spot = at.xy.div(at.z).add(center).toVar();
  const isInView = all(spot.equal(clamp(spot, vec2(0.25), lens.size.mul(0.5).add(0.25))));
  const isSeen = at.z.greaterThan(lens.range.x).and(isInView);
  const there = min(floor(spot), lastHalfOf(lens)).toVar();
  const gap = at.z.sub(load(lens.halfAhead, there).r).toVar();
  const isElsewhere = there.x.notEqual(here.x).or(there.y.notEqual(here.y));
  const isInFront = gap.greaterThan(ahead.mul(SAME_SURFACE)).and(isElsewhere);
  const share = smoothstep(0, 1, float(lens.falloff).div(gap));
  return select(isSeen, vec2(select(isInFront, share, float(0)), 1), vec2(0));
}

function scatterAt({ sample }: HalfLens, pixel: Pixel): { turn: Node<"float">; reach: Node<"float"> } {
  const swirl = fract(fract(pixel.x.mul(0.067111).add(pixel.y.mul(0.005837))).mul(52.982919));
  const reach = pixel.x.mul(0.56984).sub(pixel.y.mul(0.754878));
  return {
    turn: swirl.add(sample.mul(NEXT_SAMPLE.turn)).mul(Math.PI * 2),
    reach: fract(reach.add(sample.mul(NEXT_SAMPLE.reach))),
  };
}

export function smoothOcclusion(lens: HalfLens, input: TextureNode, along: { x: number; y: number }): Node<"vec4"> {
  const placeOf = (pixel: Pixel, ahead: Node<"float">): Place => placeAt(lens, pixel.mul(2), ahead);
  return shader(() => {
    const here = thisPixel().toVar();
    const middle = load(input, here).xy.toVar();
    const sum = vec2(middle.x, 1).toVar();
    when(isSomething(lens, middle.y), () => {
      const place = placeOf(here, middle.y).toVar();
      const up = facingAt(lens, here).toVar();
      for (const step of STEPS_ASIDE) {
        const beside = here.add(vec2(along.x * step, along.y * step));
        const there = clamp(beside, vec2(0), lastHalfOf(lens)).toVar();
        const tap = load(input, there).xy.toVar();
        const off = abs(dot(placeOf(there, tap.y).sub(place), up));
        const weight = Math.abs(step) === REACH ? 0.5 : 1;
        const share = exp(off.negate().div(lens.falloff)).mul(weight);
        sum.addAssign(vec2(tap.x, 1).mul(share));
      }
    });
    return vec4(sum.x.div(sum.y), middle.y, 0, 1);
  })();
}

export function lightInCorners(lens: Lens, occlusion: TextureNode, strength: Node<"float">): Node<"float"> {
  return shader(() => {
    const pixel = min(floor(screenUV.mul(lens.size)), lastOf(lens)).toVar();
    const depth = load(lens.depth, pixel).r.toVar();
    const light = float(1).toVar();
    when(isSkyDepth(depth).not(), () => {
      const perAhead = float(1).div(aheadOf(lens, depth)).toVar();
      const half = floor(pixel.div(2)).toVar();
      const between = pixel.sub(half.mul(2)).mul(0.5).toVar();
      const sum = vec2(0).toVar();
      for (const { x, y } of NEIGHBOURS) {
        const tap = load(occlusion, min(half.add(vec2(x, y)), lastHalfOf(lens))).xy.toVar();
        const near = mix(between.oneMinus(), between, vec2(x, y)).toVar();
        const apart = abs(tap.y.mul(perAhead).sub(1));
        const share = near.x.mul(near.y).div(apart.add(0.005));
        sum.addAssign(vec2(tap.x, 1).mul(share));
      }
      light.assign(pow(sum.x.div(sum.y), strength));
    });
    return light;
  })();
}
