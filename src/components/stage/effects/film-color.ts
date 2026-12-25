import { clamp, float, Fn as shader, max, mix, select, sRGBTransferOETF, uniform, vec3 } from "three/tsl";
import type { Node } from "three/webgpu";

export const LEVELS_OFF_FROM = 0.76;
export const ROOM_ABOVE = 1 - LEVELS_OFF_FROM;
export const FADES_TO_WHITE = 0.15;

export const USUAL_EXPOSURE = 1;
export const exposure = uniform(USUAL_EXPOSURE);

export const filmCurve = shader(([light, exposedFor]: [Node, Node]) => {
  const exposed = vec3(0).toVar();
  exposed.assign(light);
  const time = float(0).toVar();
  time.assign(exposedFor);
  exposed.assign(max(exposed.mul(time), 0));
  const peak = max(exposed.r, exposed.g, exposed.b).toVar();
  const levelled = float(1)
    .sub(float(ROOM_ABOVE ** 2).div(peak.add(ROOM_ABOVE - LEVELS_OFF_FROM)))
    .toVar();
  const colorKept = float(1).div(peak.sub(levelled).mul(FADES_TO_WHITE).add(1));
  const faded = mix(vec3(levelled), exposed.mul(levelled.div(peak)), colorKept);
  return select(peak.lessThan(LEVELS_OFF_FROM), exposed, faded);
});

export const filmed = shader(([light]: [Node<"vec3">]) => {
  const seen = vec3(0).toVar();
  seen.assign(clamp(filmCurve(light, exposure), 0, 1));
  return seen;
});

export const onScreen = shader(([seen]: [Node<"vec3">]) => {
  const shown = vec3(0).toVar();
  shown.assign(sRGBTransferOETF(seen));
  return shown;
});
