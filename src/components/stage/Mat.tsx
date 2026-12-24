import type { ReactNode } from "react";

import { GROUND } from "./photo/scene-parts.ts";

type MatProps = { size: number; cell: number; cloth: string; line: string };

export function Mat({ size, cell, cloth, line }: MatProps): ReactNode {
  const cells = Math.ceil((size * 5) / cell / 2) * 2;
  return (
    <group position-y={-0.03}>
      <mesh name={GROUND} rotation-x={-Math.PI / 2} receiveShadow>
        <planeGeometry args={[size * 40, size * 40]} />
        <meshStandardMaterial color={cloth} roughness={1} />
      </mesh>
      <gridHelper
        key={`${cells} ${line}`}
        args={[cells * cell, cells, line, line]}
        position-y={0.005}
        renderOrder={-1}
        material-transparent
        material-opacity={0.5}
        material-depthWrite={false}
      />
    </group>
  );
}
