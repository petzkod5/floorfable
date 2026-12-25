import { NearestFilter, Vector3 } from "three";
import type { DepthTexture } from "three";
import {
  abs,
  cos,
  dot,
  float,
  Fn as shader,
  If as when,
  interleavedGradientNoise,
  max,
  min,
  normalWorld,
  normalWorldGeometry,
  screenCoordinate,
  sin,
  sqrt,
  step,
  texture,
  uniform,
  vec2,
} from "three/tsl";
import type { Node } from "three/webgpu";

import { isSunSoft, sunSample } from "./sun-softness.ts";

type Spot = Node<"vec2">;
type Meters = Node<"float">;
type Look = { x: number; y: number; away: number };
type Spread = { looks: Look[]; radius: Meters };
type Receiver = { map: DepthTexture; at: Node<"vec3">; turn: Spot; steepness: Meters };
type Shadowed = { depthTexture: DepthTexture; shadowCoord: Node<"vec3"> };
export type SunView = { across: number; depth: number; direction: readonly [number, number, number] };

const TRUE_SPREAD = Math.tan((0.533 / 2) * (Math.PI / 180));
const SPREAD = TRUE_SPREAD * 2;
const FARTHEST = 8;
const STEEPEST = 12;
const SMALLEST_BLUR = 1.5;
const GOLDEN_ANGLE = Math.PI * (3 - Math.sqrt(5));
const SEARCH = lookAround(8, (share) => share);
const TAPS = lookAround(12, Math.sqrt);
const NEXT_SAMPLE = 0.754878;
const FEW_TAPS = lookAround(5, Math.sqrt);

export class SoftShadow {
  private readonly pixels: number;
  private readonly across = uniform(1);
  private readonly depth = uniform(1);
  private readonly toSun = uniform(new Vector3(0, 1, 0));

  constructor(pixels: number) {
    this.pixels = pixels;
  }

  fitTo({ across, depth, direction }: SunView): void {
    this.across.value = across;
    this.depth.value = depth;
    this.toSun.value.set(...direction).normalize();
  }

  readonly filter = ({ depthTexture, shadowCoord }: Shadowed): Node<"float"> => {
    makeReadable(depthTexture);
    return shader(() => {
      const light = float(1).toVar();
      when(dot(normalWorld, this.toSun).greaterThan(0), () => {
        const receiver = this.receiverAt(depthTexture, shadowCoord);
        const smallest = this.across.mul(SMALLEST_BLUR / this.pixels).toVar();
        when(isSunSoft, () => {
          light.assign(this.softLight(receiver, smallest));
        });
        when(isSunSoft.not(), () => {
          light.assign(this.lightThrough(receiver, { looks: FEW_TAPS, radius: smallest }));
        });
      });
      return light;
    })();
  };

  private receiverAt(map: DepthTexture, at: Node<"vec3">): Receiver {
    const angle = interleavedGradientNoise(screenCoordinate.xy)
      .add(sunSample.mul(NEXT_SAMPLE))
      .mul(Math.PI * 2)
      .toVar();
    const facing = min(abs(dot(normalWorldGeometry, this.toSun)), 1).toVar();
    const slope = sqrt(facing.mul(facing).oneMinus()).div(max(facing, 1e-3));
    return {
      map,
      at: at.toVar(),
      turn: vec2(cos(angle), sin(angle)).toVar(),
      steepness: min(slope, STEEPEST).toVar(),
    };
  }

  private softLight(receiver: Receiver, smallest: Meters): Node<"float"> {
    const radius = float(FARTHEST * SPREAD).toVar();
    const blocked = float(0).toVar();
    const found = vec2(0).toVar();
    for (const look of SEARCH) {
      const gap = this.gapAt(receiver, look, radius).toVar();
      const isBlocked = step(0, gap).toVar();
      const isInCone = step(radius.mul(look.away), gap.mul(SPREAD).add(smallest));
      blocked.addAssign(isBlocked);
      found.addAssign(vec2(gap, 1).mul(isBlocked).mul(isInCone));
    }
    const light = float(1).toVar();
    when(found.y.greaterThan(0), () => {
      const distance = min(found.x.div(found.y), FARTHEST);
      const blur = max(distance.mul(SPREAD), smallest).toVar();
      when(blocked.greaterThan(SEARCH.length - 0.5), () => {
        light.assign(0);
      });
      when(blocked.lessThan(SEARCH.length - 0.5), () => {
        light.assign(this.lightThrough(receiver, { looks: TAPS, radius: blur }));
      });
    });
    return light;
  }

  private lightThrough(receiver: Receiver, { looks, radius }: Spread): Node<"float"> {
    const blocked = float(0).toVar();
    for (const look of looks) {
      blocked.addAssign(step(0, this.gapAt(receiver, look, radius)));
    }
    return blocked.div(looks.length).oneMinus();
  }

  private gapAt({ map, at, turn, steepness }: Receiver, { x, y, away }: Look, radius: Meters): Meters {
    const turned = vec2(turn.x.mul(x).sub(turn.y.mul(y)), turn.y.mul(x).add(turn.x.mul(y)));
    const nearest = texture(map, at.xy.add(turned.mul(radius).div(this.across))).level(float(0)).r;
    return at.z.sub(nearest).mul(this.depth).sub(radius.mul(steepness).mul(away));
  }
}

function makeReadable(map: DepthTexture): void {
  map.compareFunction = null;
  map.minFilter = NearestFilter;
  map.magFilter = NearestFilter;
}

function lookAround(count: number, spread: (share: number) => number): Look[] {
  return Array.from({ length: count }, (_, index) => {
    const away = spread((index + 0.5) / count);
    const angle = index * GOLDEN_ANGLE;
    return { x: Math.cos(angle) * away, y: Math.sin(angle) * away, away };
  });
}
