import type { ReactNode } from "react";
import type { Material } from "three";

import type { Spot } from "../../lib/plan/geometry.ts";
import type { Room } from "../../lib/plan/model.ts";
import { useRoomShape } from "./use-room-shape.ts";

type FloorProps = { room: Room; material: Material; holes?: Spot[][] };

export function Floor({ room, material, holes }: FloorProps): ReactNode {
  const shapes = useRoomShape(room.corners, holes);
  return (
    <mesh rotation-x={Math.PI / 2} material={material} receiveShadow>
      <shapeGeometry args={[shapes]} />
    </mesh>
  );
}
