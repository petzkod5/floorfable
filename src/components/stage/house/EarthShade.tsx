import type { ReactNode } from "react";
import { DoubleSide } from "three";

import type { House } from "../../../lib/house/house.ts";
import { outlinesOf } from "../../../lib/house/shell.ts";
import type { Spot } from "../../../lib/plan/geometry.ts";
import { useRoomShape } from "../use-room-shape.ts";

const DEPTH = -0.2;
const BEYOND_THE_HOUSE = 8;

export function EarthShade({ house }: { house: House }): ReactNode {
  return house.levels.some(({ base }) => base < 0) && <Shade house={house} />;
}

function Shade({ house }: { house: House }): ReactNode {
  const x = house.width / 2 + BEYOND_THE_HOUSE;
  const z = house.depth / 2 + BEYOND_THE_HOUSE;
  const shapes = useRoomShape(squareOf(x, z), outlinesOf(house.ground.holes));
  return (
    <mesh rotation-x={Math.PI / 2} position-y={DEPTH} castShadow>
      <shapeGeometry args={[shapes]} />
      <meshBasicMaterial colorWrite={false} depthWrite={false} shadowSide={DoubleSide} />
    </mesh>
  );
}

function squareOf(x: number, z: number): Spot[] {
  return [
    { x: -x, z: -z },
    { x, z: -z },
    { x, z },
    { x: -x, z },
  ];
}
