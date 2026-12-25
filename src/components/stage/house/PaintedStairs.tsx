import type { ReactNode } from "react";
import { Color } from "three";

import { treadsOf } from "../../../lib/house/ramps.ts";
import type { Ramp } from "../../../lib/house/ramps.ts";
import type { HouseStair } from "../../../lib/house/stairs.ts";
import { useMeasuredMaterial } from "../indoor-light/use-measured-material.ts";

const NEAR = new Color("#8c8f94");
const DEEP = new Color("#1a1c1f");
const JUST_ABOVE_FLOOR = 0.008;
const GAP = 0.03;

export function PaintedStairs({ stairs, height }: { stairs: HouseStair[]; height: number }): ReactNode {
  return stairs.flatMap(({ ramps, bottom, top }) =>
    ramps
      .flatMap((ramp) => treadsOf(ramp))
      .map((tread) => (
        <PaintedTread
          key={`${tread.box.at.x},${tread.box.at.z}`}
          tread={tread}
          depth={(top - tread.high) / (top - bottom)}
          height={height}
        />
      )),
  );
}

function PaintedTread({ tread, depth, height }: { tread: Ramp; depth: number; height: number }): ReactNode {
  const { at, along, width, depth: across } = tread.box;
  const color = `#${NEAR.clone().lerp(DEEP, depth).getHexString()}`;
  const material = useMeasuredMaterial({ color, roughness: 0.9 });
  return (
    <mesh
      material={material}
      position={[at.x, height + JUST_ABOVE_FLOOR, at.z]}
      rotation-y={-Math.atan2(along.z, along.x)}
    >
      <boxGeometry args={[Math.max(width - GAP, GAP), 0.002, across]} />
    </mesh>
  );
}
