import { useMemo } from "react";
import type { ReactNode } from "react";
import { Color, Float32BufferAttribute } from "three";

import { gridLines } from "../../lib/house/grid-lines.ts";
import type { Spot } from "../../lib/plan/geometry.ts";
import { GROUND } from "./photo/scene-parts.ts";
import { MAT_CLOTH, MAT_LINE } from "./stage-colors.ts";
import { useRoomShape } from "./use-room-shape.ts";

type MatProps = { size: number; cell: number; holes: Spot[][] };

const LINE = new Color(MAT_LINE).toArray();

export function Mat({ size, cell, holes }: MatProps): ReactNode {
  const cells = Math.ceil((size * 5) / cell / 2) * 2;
  const lines = useMemo(() => layLines(gridLines(cells, cell, holes)), [cells, cell, holes]);
  const cloth = useRoomShape(
    useMemo(() => squareOf(size * 20), [size]),
    holes,
  );
  return (
    <group position-y={-0.03}>
      <mesh name={holes.length === 0 ? GROUND : ""} rotation-x={-Math.PI / 2} scale-y={-1} receiveShadow>
        <shapeGeometry args={[cloth]} />
        <meshStandardMaterial color={MAT_CLOTH} roughness={1} />
      </mesh>
      <gridHelper
        key={cells}
        args={[cells * cell, cells, MAT_LINE, MAT_LINE]}
        geometry-attributes-position={lines.position}
        geometry-attributes-color={lines.color}
        position-y={0.005}
        renderOrder={-1}
        material-transparent
        material-opacity={0.5}
        material-depthWrite={false}
      />
    </group>
  );
}

function layLines(places: number[]): Record<"position" | "color", Float32BufferAttribute> {
  const colors = Array.from({ length: places.length / 3 }, () => LINE).flat();
  return { position: new Float32BufferAttribute(places, 3), color: new Float32BufferAttribute(colors, 3) };
}

function squareOf(reach: number): Spot[] {
  return [
    { x: -reach, z: -reach },
    { x: reach, z: -reach },
    { x: reach, z: reach },
    { x: -reach, z: reach },
  ];
}
