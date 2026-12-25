import {
  abs,
  cameraPosition,
  cameraViewMatrix,
  cross,
  dot,
  float,
  Fn as shader,
  If as when,
  length,
  log2,
  max,
  min,
  mix,
  normalize,
  normalView,
  positionView,
  positionViewDirection,
  pow,
  reflect,
  roughness,
  smoothstep,
  sqrt,
  vec3,
  vec4,
} from "three/tsl";
import type { Node } from "three/webgpu";

import type { FloorMirror, RoomInFloor } from "./room-in-floor.ts";

type Direction = Node<"vec3">;
export type LightOnFloor = Record<"directDiffuse" | "indirectDiffuse" | "indirectSpecular", Direction>;

type Smear = Record<"center" | "tall" | "wide", Node<"vec2">>;

const NEARLY_FLOOR_LEVEL = 0.03;
const STILL_POLISHED = 0.6;
const DULL = 0.9;
const TAPS = [-1.8, -1.2, -0.6, 0, 0.6, 1.2, 1.8].flatMap((up) =>
  [-0.9, 0, 0.9].map((aside) => ({ up, aside, share: Math.exp(-0.5 * (up ** 2 + aside ** 2)) })),
);

function roomInFloor(room: RoomInFloor, up: Direction, rise: Node<"float">): Direction {
  return shader(() => {
    const ray = reflect(positionViewDirection.negate(), up).toVar();
    const across = normalize(cross(ray, up)).toVar();
    const along = cross(across, ray).toVar();
    const seen = inPicture(room, positionView).toVar();
    const far = distanceBeyond(room, seen).toVar();
    const hit = positionView.add(ray.mul(far)).toVar();
    const scatter = roughness.mul(roughness).mul(0.3).toVar();
    const lowest = rise.div(sqrt(min(rise.mul(rise), 0.99).oneMinus())).toVar();
    const tallest = min(scatter, lowest.mul(0.6));
    const base = inPicture(room, hit).toVar();
    const tall = inPicture(room, hit.add(along.mul(far).mul(tallest))).sub(base);
    const wide = inPicture(room, hit.add(across.mul(far).mul(scatter).mul(rise))).sub(base);
    const higher = inPicture(room, positionView.add(along.mul(length(positionView)).mul(0.01)));
    const center = inPicture(room, hit.add(bumpAlong(ray, up).mul(far).mul(min(1, lowest))));
    return softened(room, {
      center: center.add(normalize(higher.sub(seen).mul(room.size)).div(room.size)).toVar(),
      tall: tall.toVar(),
      wide: wide.toVar(),
    });
  })();
}

function inPicture({ toPicture }: RoomInFloor, at: Direction): Node<"vec2"> {
  const found = toPicture.mul(vec4(at, 1)).toVar();
  return found.xy.div(found.w);
}

function distanceBeyond({ picture }: RoomInFloor, seen: Node<"vec2">): Node<"float"> {
  const gradual = picture.sample(seen).level(float(2)).a;
  const sharp = picture.sample(seen).level(float(0)).a;
  const beyond = min(min(gradual, sharp), 0.9).toVar();
  return length(positionView).mul(beyond).div(beyond.oneMinus());
}

function bumpAlong(ray: Direction, up: Direction): Direction {
  const tilt = normalView
    .sub(up.mul(dot(normalView, up)))
    .mul(0.25)
    .toVar();
  return tilt.sub(ray.mul(dot(tilt, ray)));
}

function softened({ picture, size }: RoomInFloor, { center, tall, wide }: Smear): Direction {
  const spread = max(length(tall.mul(size)).mul(0.6), length(wide.mul(size)).mul(0.8));
  const level = log2(max(1, spread)).toVar();
  const sum = vec4(0).toVar();
  for (const { up, aside, share } of TAPS) {
    const spot = center.add(tall.mul(up)).add(wide.mul(aside));
    sum.addAssign(vec4(picture.sample(spot).level(level).rgb, 1).mul(share));
  }
  return sum.rgb.div(sum.a);
}

export function addReflection({ room, strongest }: FloorMirror, light: LightOnFloor): void {
  const up = normalize(cameraViewMatrix.mul(vec4(0, 1, 0, 0)).xyz).toVar();
  const rise = dot(positionViewDirection, up).toVar();
  const isUnderfoot = abs(cameraPosition.y.add(dot(positionView, up))).lessThan(NEARLY_FLOOR_LEVEL);
  when(room.isSeen.and(isUnderfoot).and(rise.greaterThan(0)), () => {
    const polish = smoothstep(STILL_POLISHED, DULL, roughness).oneMinus();
    const straightDown = mix(float(0.3), float(0.12), room.indoors);
    const mirrored = mix(straightDown, float(1), pow(rise.oneMinus(), 3)).mul(strongest).mul(polish).toVar();
    const kept = mirrored.mul(room.indoors).oneMinus().toVar();
    light.indirectSpecular.assign(vec3(roomInFloor(room, up, rise)).mul(mirrored));
    light.indirectDiffuse.mulAssign(kept);
    light.directDiffuse.mulAssign(kept);
  });
}
