import { useMemo } from "react";
import type { ReactNode } from "react";
import { Shape, Vector2 } from "three";
import type { Material } from "three";

import type { Room } from "../../lib/plan/model.ts";
import { WALL_HEIGHT } from "../../lib/plan/walls.ts";

type FloorProps = { room: Room; floor: Material; ceiling: Material | null };

export function Floor({ room, floor, ceiling }: FloorProps): ReactNode {
  const shape = useMemo(() => new Shape(room.corners.map(({ x, z }) => new Vector2(x, z))), [room]);
  return (
    <>
      <mesh rotation-x={Math.PI / 2} material={floor} receiveShadow>
        <shapeGeometry args={[shape]} />
      </mesh>
      {ceiling && (
        <mesh rotation-x={Math.PI / 2} position-y={WALL_HEIGHT} material={ceiling}>
          <shapeGeometry args={[shape]} />
        </mesh>
      )}
    </>
  );
}
