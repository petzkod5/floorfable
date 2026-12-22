import { useEffect, useMemo } from "react";
import type { ReactNode } from "react";
import { CustomBlending, ZeroFactor } from "three";
import type { Material } from "three";

import type { Wall } from "../../lib/plan/model.ts";
import { GLASS_THICKNESS, wallPieces } from "../../lib/plan/walls.ts";
import type { WallPiece } from "../../lib/plan/walls.ts";
import { withKeys } from "../../lib/with-keys.ts";
import { placePiece, solidWalls } from "./wall-geometry.ts";

export function Walls({ walls, material }: { walls: Wall[]; material: Material }): ReactNode {
  const solid = useMemo(() => solidWalls(walls), [walls]);
  useEffect(() => () => solid.dispose(), [solid]);
  return (
    <>
      <mesh geometry={solid} material={material} castShadow receiveShadow />
      {withKeys(walls, ({ start, end }) => `${start.x},${start.z},${end.x},${end.z}`).map(({ key, item: wall }) => (
        <Panes key={key} wall={wall} />
      ))}
    </>
  );
}

function Panes({ wall }: { wall: Wall }): ReactNode {
  return wallPieces(wall)
    .filter(({ material }) => material === "glass")
    .map((pane) => <Pane key={pane.from} wall={wall} pane={pane} />);
}

function Pane({ wall, pane }: { wall: Wall; pane: WallPiece }): ReactNode {
  const { position, angle } = placePiece(wall, pane);
  return (
    <mesh position={position} rotation-y={angle}>
      <boxGeometry args={[pane.to - pane.from, pane.top - pane.bottom, GLASS_THICKNESS]} />
      <meshStandardMaterial
        color="#a9d3e0"
        transparent
        opacity={0.25}
        roughness={0.1}
        depthWrite={false}
        blending={CustomBlending}
        blendSrcAlpha={ZeroFactor}
        blendDstAlpha={ZeroFactor}
      />
    </mesh>
  );
}
