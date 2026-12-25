import { invalidate } from "@react-three/fiber";
import { useEffect, useLayoutEffect, useMemo } from "react";
import type { ReactNode } from "react";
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
import { GlassMaterial } from "./glass-material.ts";
import { paintWalls, targetAt } from "./paint-walls.ts";
import type { RiseRef } from "./rise.ts";
import { useRisingWalls } from "./use-rising-walls.ts";
import { placePiece } from "./wall-geometry.ts";
import { WindowFrames } from "./WindowFrames.tsx";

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
  const { solid, outline, panesByWall } = useRisingWalls(paintwork, rise);
  const glass = useMemo(() => new GlassMaterial(), []);
  const { preview, pointAt } = aiming;
  useEffect(() => () => glass.dispose(), [glass]);
  useLayoutEffect(() => {
    paintWalls(solid, paintwork, coats, preview);
    invalidate();
  }, [solid, paintwork, coats, preview]);
  return (
    <>
      <mesh geometry={solid} material={outline} renderOrder={WALL_OUTLINES_FIRST} />
      <mesh geometry={solid} material={material} castShadow receiveShadow />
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
      <WindowFrames walls={plan.walls} storey={storey} rise={rise} coats={coats} aiming={aiming} />
      <group ref={panesByWall}>
        {withKeys(plan.walls, ({ start, end }) => `${start.x},${start.z},${end.x},${end.z}`).map(
          ({ key, item: wall }) => (
            <group key={key}>
              <Panes wall={wall} glass={glass} />
            </group>
          ),
        )}
      </group>
    </>
  );
}

function Panes({ wall, glass }: { wall: Wall; glass: Material }): ReactNode {
  return wallPieces(wall)
    .filter(({ material }) => material === "glass")
    .map((pane) => <Pane key={pane.from} wall={wall} pane={pane} glass={glass} />);
}

function Pane({ wall, pane, glass }: { wall: Wall; pane: WallPiece; glass: Material }): ReactNode {
  const { position, angle } = placePiece(wall, pane);
  return (
    <mesh position={position} rotation-y={angle} material={glass}>
      <boxGeometry args={[pane.to - pane.from, pane.top - pane.bottom, GLASS_THICKNESS]} />
    </mesh>
  );
}
