import type { ReactNode } from "react";
import { DoubleSide } from "three";

import type { House } from "../../../lib/house/house.ts";
import { cornersOfSlab, outlinesOf } from "../../../lib/house/shell.ts";
import { useRoomShape } from "../use-room-shape.ts";

const DEPTH = -0.2;
const BEYOND_THE_HOUSE = 8;

export function EarthShade({ house }: { house: House }): ReactNode {
  return house.levels.some(({ base }) => base < 0) && <Shade house={house} />;
}

function Shade({ house }: { house: House }): ReactNode {
  const x = house.width / 2 + BEYOND_THE_HOUSE;
  const z = house.depth / 2 + BEYOND_THE_HOUSE;
  const shapes = useRoomShape(
    cornersOfSlab({ x: -x, z: -z, width: x * 2, depth: z * 2 }),
    outlinesOf(house.ground.holes),
  );
  return (
    <mesh rotation-x={Math.PI / 2} position-y={DEPTH} castShadow>
      <shapeGeometry args={[shapes]} />
      <meshBasicMaterial colorWrite={false} depthWrite={false} shadowSide={DoubleSide} />
    </mesh>
  );
}
