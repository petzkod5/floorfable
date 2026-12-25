import {
  dFdx,
  dFdy,
  float,
  Fn as shader,
  If as when,
  int,
  length,
  max,
  mix,
  smoothstep,
  uv,
  varying,
  vec2,
  vec4,
} from "three/tsl";
import type { Node } from "three/webgpu";

import { FINISH_NAMES } from "../../../lib/finishes.ts";
import { RELIEF_NAMES, RELIEFS } from "../../../lib/reliefs.ts";
import type { Relief } from "../../../lib/reliefs.ts";
import type { FurnitureRelief, ReliefLayer } from "./furniture-relief.ts";
import { isReliefShown } from "./relief-shown.ts";

type Spot = { at: Node<"vec2">; across: Node<"vec2">; down: Node<"vec2"> };
type Felt = { normal: Node<"vec3">; roughness: Node<"float"> };

const STARTS_TO_FADE = 0.35;
const IS_GONE = 0.5;

export function feelRelief({ layers }: FurnitureRelief, finish: Node<"int">): Felt {
  const finishHere = int(varying<"float">(float(finish)).round());
  const felt = shader(() => {
    const at = uv().toVar();
    const spot = { at, across: dFdx(at).toVar(), down: dFdy(at).toVar() };
    const seen = vec4(0.5, 0.5, 1, 1).toVar();
    for (const name of RELIEF_NAMES) {
      const isHere = finishHere.equal(FINISH_NAMES.indexOf(name));
      when(isReliefShown.and(isHere), () => {
        const share = shareSeen(spot, RELIEFS[name]);
        seen.assign(mix(seen, sampleLayer(layers[name], spot, RELIEFS[name].meters), share));
      });
    }
    return seen;
  })().toVar();
  return { normal: felt.xyz, roughness: felt.w };
}

function shareSeen({ across, down }: Spot, { finest }: Relief): Node<"float"> {
  const pixel = vec2(length(vec2(across.x, down.x)), length(vec2(across.y, down.y)));
  const covered = pixel.div(vec2(finest.along, finest.across));
  return smoothstep(STARTS_TO_FADE, IS_GONE, max(covered.x, covered.y)).oneMinus();
}

function sampleLayer(
  { normal, roughness, averageRoughness }: ReliefLayer,
  { at, across, down }: Spot,
  meters: number,
): Node<"vec4"> {
  const sample = (picture: ReliefLayer["normal"]): Node<"vec4"> =>
    picture.sample(at.div(meters)).grad(across.div(meters), down.div(meters));
  return vec4(sample(normal).xyz, sample(roughness).g.div(averageRoughness));
}
