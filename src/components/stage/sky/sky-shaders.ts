import type { Matrix4, Texture, Vector2, Vector3 } from "three";
import {
  cameraPosition,
  cameraProjectionMatrix,
  cameraViewMatrix,
  Discard as leaveOut,
  distance,
  dot,
  exp,
  float,
  floor,
  Fn as shader,
  fract,
  fwidth,
  If as when,
  max,
  min,
  mix,
  normalize,
  positionGeometry,
  positionView,
  positionWorld,
  pow,
  screenCoordinate,
  smoothstep,
  sqrt,
  texture,
  varying,
  vec2,
  vec3,
  vec4,
} from "three/tsl";
import type { Node, UniformNode } from "three/webgpu";

import { SKY_COLUMNS, SKY_ROWS } from "../../../lib/sky-data.ts";
import { exposure as filmExposure } from "../effects/film-color.ts";
import { AIR, HAZE_FADE, HAZE_FOCUS, HAZE_SCALE, NO_LIGHT, RAY, SUN_HEIGHTS, VIEW_ANGLES } from "./air.ts";
import { BRIGHTEST_SKY } from "./sky-light.ts";

type Direction = Node<"vec3">;
export type SkyInputs = {
  sun: UniformNode<"vec3", Vector3>;
  sunColumn: UniformNode<"float", number>;
  frame: UniformNode<"mat4", Matrix4>;
  exposure: UniformNode<"vec3", Vector3>;
  disc: UniformNode<"vec3", Vector3>;
  flatSky: UniformNode<"vec3", Vector3>;
  night: UniformNode<"float", number>;
  shown: UniformNode<"float", number>;
  fade: UniformNode<"vec2", Vector2>;
};
export type SkySource = { inputs: SkyInputs; scattering: Texture };

const GRAIN = 200;
const SEEN = 2.4;
const GLARE = 0.03;

export function domeCorner(): Node<"vec4"> {
  const turned = cameraViewMatrix.mul(vec4(positionGeometry, 0)).xyz;
  const onScreen = cameraProjectionMatrix.mul(vec4(turned, 1)).toVar();
  return vec4(onScreen.xy, onScreen.w, onScreen.w);
}

export function domeColor(sky: SkySource): Node<"vec4"> {
  return vec4(skyColor(sky, varying(positionGeometry)), 1);
}

export function hazeColor(sky: SkySource): Node<"vec4"> {
  const { fade } = sky.inputs;
  return shader(() => {
    const opacity = smoothstep(fade.x, fade.y, positionView.z.negate()).toVar();
    leaveOut(opacity.equal(0));
    return vec4(skyColor(sky, positionWorld.sub(cameraPosition)), opacity);
  })();
}

export function skyColor({ inputs, scattering }: SkySource, ray: Direction): Direction {
  const { frame, exposure, flatSky, night, shown } = inputs;
  return shader(() => {
    const view = normalize(frame.mul(vec4(ray, 0)).xyz).toVar();
    const edge = fwidth(distance(view, inputs.sun)).toVar();
    const color = flatSky.toVar();
    when(shown.greaterThan(0), () => {
      const air = airLight({ inputs, scattering }, view).mul(exposure);
      const sky = mix(levelOff(air).div(filmExposure), flatSky, night).add(sunLight(inputs, view, edge));
      color.assign(mix(flatSky, hideBands(sky), shown));
    });
    return color;
  })();
}

function airLight({ inputs, scattering }: SkySource, view: Direction): Direction {
  const above = normalize(vec3(view.x, max(view.y, 0), view.z)).toVar();
  const cosine = dot(above, inputs.sun).toVar();
  const angle = cosine
    .add(1)
    .mul((VIEW_ANGLES - 1) / 2)
    .toVar();
  const near = min(floor(angle), VIEW_ANGLES - 2).toVar();
  const row = airAhead(above.y).mul(SKY_ROWS - 1);
  const readAt = (step: Node<"float">): Node<"vec4"> => {
    const spot = vec2(step.mul(SUN_HEIGHTS).add(inputs.sunColumn), row).add(0.5);
    return texture(scattering)
      .sample(spot.div(vec2(SKY_COLUMNS, SKY_ROWS)))
      .level(float(0));
  };
  const seen = mix(readAt(near), readAt(near.add(1)), angle.sub(near)).toVar();
  const haze = seen.rgb.mul(seen.a.div(max(seen.r, NO_LIGHT))).div(vec3(...HAZE_FADE.toArray()));
  const spread = cosine.mul(cosine).add(1).toVar();
  const focused = pow(float(1 + HAZE_FOCUS ** 2).sub(cosine.mul(2 * HAZE_FOCUS)), 1.5);
  const light = seen.rgb.mul(3 / (16 * Math.PI)).add(haze.mul(HAZE_SCALE).div(focused));
  return light.mul(spread).mul(vec3(...AIR.skyRadianceToRelativeLuminance.toArray()));
}

function airAhead(up: Node<"float">): Node<"float"> {
  const rise = up.mul(RAY.bottom);
  const through = sqrt(rise.mul(rise).add(RAY.longest ** 2)).sub(rise);
  return through.sub(RAY.thickness).div(RAY.longest - RAY.thickness);
}

function sunLight({ sun, disc }: SkyInputs, view: Direction, edge: Node<"float">): Direction {
  const off = distance(view, sun).toVar();
  const outside = smoothstep(edge.negate().add(AIR.sunAngularRadius), edge.add(AIR.sunAngularRadius), off);
  const glare = exp(off.mul(-50)).mul(GLARE);
  return disc.mul(outside.oneMinus().add(glare));
}

function levelOff(sky: Direction): Direction {
  const brightness = dot(sky, vec3(0.2126, 0.7152, 0.0722));
  return sky.div(brightness.div(BRIGHTEST_SKY).add(1));
}

function hideBands(color: Direction): Direction {
  const place = dot(screenCoordinate.xy, vec2(0.06711056, 0.00583715));
  const noise = fract(fract(place).mul(52.9829189)).sub(0.5);
  const seen = pow(color, vec3(1 / SEEN)).add(noise.div(GRAIN));
  return pow(max(seen, 0), vec3(SEEN));
}
