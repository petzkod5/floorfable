import { useEffect, useMemo } from "react";
import type { ReactNode } from "react";
import { DoubleSide } from "three";

import type { Wall } from "../../lib/plan/model.ts";
import { wallPieces } from "../../lib/plan/walls.ts";
import type { WallPiece } from "../../lib/plan/walls.ts";
import { withKeys } from "../../lib/with-keys.ts";
import { placePiece, solidWalls } from "./wall-geometry.ts";

const GLASS_THICKNESS = 0.02;

export function Walls({ walls }: { walls: Wall[] }): ReactNode {
  const solid = useMemo(() => solidWalls(walls), [walls]);
  useEffect(() => () => solid.dispose(), [solid]);
  return (
    <>
      <mesh geometry={solid} castShadow receiveShadow>
        <meshStandardMaterial vertexColors roughness={0.95} shadowSide={DoubleSide} />
      </mesh>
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
      <meshStandardMaterial color="#a9d3e0" transparent opacity={0.35} roughness={0.1} />
    </mesh>
  );
}
