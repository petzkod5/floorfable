import { useEffect, useMemo } from "react";
import type { ReactNode } from "react";
import { DoubleSide, Shape, Vector2 } from "three";

import type { Room } from "../../lib/plan/model.ts";
import { WALL_HEIGHT } from "../../lib/plan/walls.ts";
import { createSquareMeterOfFloor } from "./floor-texture.ts";
import { FOAM } from "./stage-colors.ts";

export function Floor({ room, ceiling }: { room: Room; ceiling: boolean }): ReactNode {
  const shape = useMemo(() => new Shape(room.corners.map(({ x, z }) => new Vector2(x, z))), [room]);
  const texture = useMemo(() => createSquareMeterOfFloor(room.kind), [room.kind]);
  useEffect(() => () => texture.dispose(), [texture]);

  return (
    <>
      <mesh rotation-x={Math.PI / 2} receiveShadow>
        <shapeGeometry args={[shape]} />
        <meshStandardMaterial map={texture} side={DoubleSide} roughness={0.9} />
      </mesh>
      {ceiling && (
        <mesh rotation-x={Math.PI / 2} position-y={WALL_HEIGHT}>
          <shapeGeometry args={[shape]} />
          <meshStandardMaterial color={FOAM} side={DoubleSide} />
        </mesh>
      )}
    </>
  );
}
