import { invalidate } from "@react-three/fiber";
import { useLayoutEffect, useMemo } from "react";
import type { ReactNode } from "react";
import { CustomBlending, ZeroFactor } from "three";
import type { Material } from "three";

import type { Plan, Wall } from "../../lib/plan/model.ts";
import type { Coat } from "../../lib/plan/paint/coats.ts";
import { planPaintwork } from "../../lib/plan/paint/paintwork.ts";
import { GLASS_THICKNESS, wallPieces } from "../../lib/plan/walls.ts";
import type { WallPiece } from "../../lib/plan/walls.ts";
import { withKeys } from "../../lib/with-keys.ts";
import { WALL_OUTLINES_FIRST } from "./draw-order.ts";
import { Touchable } from "./edit/Touchable.tsx";
import type { Aiming } from "./edit/use-aiming.ts";
import { paintWalls, targetAt } from "./paint-walls.ts";
import type { RiseRef } from "./rise.ts";
import { useRisingWalls } from "./use-rising-walls.ts";
import { placePiece } from "./wall-geometry.ts";

type WallsProps = {
  plan: Plan;
  storey: number;
  material: Material;
  rise: RiseRef;
  coats: Coat[];
  aiming: Aiming;
};

export function Walls({ plan, storey, material, rise, coats, aiming }: WallsProps): ReactNode {
  const paintwork = useMemo(() => planPaintwork(plan, storey), [plan, storey]);
  const { solid, shadow, outline, panesByWall } = useRisingWalls(paintwork.walls, rise);
  const { preview, pointAt } = aiming;
  useLayoutEffect(() => {
    paintWalls(solid, paintwork, coats, preview);
    invalidate();
  }, [solid, paintwork, coats, preview]);
  return (
    <>
      <mesh geometry={solid} material={outline} renderOrder={WALL_OUTLINES_FIRST} />
      <mesh geometry={solid} material={material} customDepthMaterial={shadow} castShadow receiveShadow />
      {pointAt && (
        <Touchable
          geometry={solid}
          pointAt={pointAt}
          find={({ faceIndex, point, eventObject }) =>
            typeof faceIndex === "number"
              ? targetAt(paintwork, faceIndex, eventObject.worldToLocal(point.clone()))
              : null
          }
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
