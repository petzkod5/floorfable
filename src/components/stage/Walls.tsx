import { useMemo } from "react";
import type { ReactNode } from "react";
import { CustomBlending, ZeroFactor } from "three";
import type { Material } from "three";

import type { Plan, Wall } from "../../lib/plan/model.ts";
import { planPaintwork } from "../../lib/plan/paint/paintwork.ts";
import { GLASS_THICKNESS, wallPieces } from "../../lib/plan/walls.ts";
import type { WallPiece } from "../../lib/plan/walls.ts";
import { withKeys } from "../../lib/with-keys.ts";
import type { Decorating } from "./decorating.ts";
import type { RiseRef } from "./rise.ts";
import { usePaintedWalls } from "./use-painted-walls.ts";
import { useRisingWalls } from "./use-rising-walls.ts";
import { placePiece } from "./wall-geometry.ts";

type WallsProps = { plan: Plan; material: Material; rise: RiseRef; decorating: Decorating };

export function Walls({ plan, material, rise, decorating }: WallsProps): ReactNode {
  const paintwork = useMemo(() => planPaintwork(plan), [plan]);
  const { solid, shadow, panesByWall } = useRisingWalls(paintwork.walls, rise);
  const { point, paint } = usePaintedWalls(solid, paintwork, decorating);
  return (
    <>
      <mesh geometry={solid} material={material} customDepthMaterial={shadow} castShadow receiveShadow />
      {decorating.painter && (
        <mesh
          geometry={solid}
          visible={false}
          dispose={null}
          onPointerMove={point}
          onPointerOut={() => point(null)}
          onClick={paint}
        />
      )}
      <group ref={panesByWall}>
        {withKeys(plan.walls, ({ start, end }) => `${start.x},${start.z},${end.x},${end.z}`).map(
          ({ key, item: wall }) => (
            <group key={key}>
              <Panes wall={wall} />
            </group>
          ),
        )}
      </group>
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
