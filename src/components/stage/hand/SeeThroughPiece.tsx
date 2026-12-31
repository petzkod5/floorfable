import { invalidate } from "@react-three/fiber";
import { useEffect, useLayoutEffect, useMemo, useRef, useSyncExternalStore } from "react";
import type { ReactNode } from "react";
import type { BufferGeometry, Group } from "three";

import type { House } from "../../../lib/house/house.ts";
import { FURNITURE } from "../../../lib/plan/furniture/catalog.ts";
import type { ShownPiece } from "../../../lib/plan/furniture/catalog.ts";
import type { ComingPiece, ComingPieces } from "../coming-piece.ts";
import type { FurnitureModels } from "../furniture-models.ts";
import type { LiftRef } from "../lift.ts";
import { Lifted } from "../Lifted.tsx";
import type { Verdict } from "../plan/take-hold.ts";
import { GlassInHand } from "../showers/GlassInHand.tsx";
import { shapeInHand } from "../store-models/shape-in-hand.ts";
import type { StoreModels } from "../store-models/store-model.ts";
import { FloorMark } from "./FloorMark.tsx";
import { nearestFacesOnly, SeeThroughMaterial } from "./see-through-material.ts";

type Models = { models: FurnitureModels; own: StoreModels };
type SeeThroughPieceProps = Models & { house: House; coming: ComingPieces; lift: LiftRef };

const UNTURNED = { at: { x: 0, z: 0 }, angle: 0 };
const TO_BUILD_SHADERS_EARLY: ShownPiece = { type: "plant", bottom: 0, ...FURNITURE.plant, ...UNTURNED };
const DEPTH_FIRST = 1;
const THEN_COLOR = 2;

export function SeeThroughPiece({ house, models, own, coming, lift }: SeeThroughPieceProps): ReactNode {
  const group = useRef<Group>(null);
  const piece = useSyncExternalStore(coming.subscribe, () => onWalk(coming)?.piece ?? null);
  const verdict = useSyncExternalStore(coming.subscribe, () => onWalk(coming)?.verdict ?? null);
  const shape = useMemo(() => seeThroughShape(piece, { models, own }), [piece, models, own]);
  const color = useMemo(() => new SeeThroughMaterial(), []);
  const depth = useMemo(() => nearestFacesOnly(), []);

  useEffect(() => () => shape.dispose(), [shape]);
  useEffect(
    () => () => {
      color.dispose();
      depth.dispose();
    },
    [color, depth],
  );

  useLayoutEffect(() => {
    const follow = (): void => {
      const now = onWalk(coming);
      if (now) {
        const { at, angle } = now.place;
        group.current?.position.set(at.x, house.levels[now.floor]?.base ?? 0, at.z);
        group.current?.rotation.set(0, angle, 0);
        color.show(now.verdict);
      }
      invalidate();
    };
    follow();
    return coming.subscribe(follow);
  }, [coming, house, color]);

  return (
    <Lifted lift={lift}>
      <group ref={group}>
        <mesh geometry={shape} material={depth} renderOrder={DEPTH_FIRST} />
        <mesh geometry={shape} material={color} renderOrder={THEN_COLOR} receiveShadow />
        <GlassInHand piece={piece} renderOrder={THEN_COLOR} />
        {piece && verdict && (
          <group position={[0, markHeight(piece, verdict), 0]}>
            <FloorMark width={piece.width} depth={piece.depth} verdict={verdict} />
          </group>
        )}
      </group>
    </Lifted>
  );
}

function markHeight({ bottom }: ShownPiece, verdict: Verdict): number {
  return verdict === "refused" ? 0 : bottom;
}

function onWalk(coming: ComingPieces): (ComingPiece & { verdict: Verdict }) | null {
  const now = coming.get();
  return now?.verdict ? { ...now, verdict: now.verdict } : null;
}

function seeThroughShape(piece: ShownPiece | null, models: Models): BufferGeometry {
  return piece ? shapeInHand(piece, models) : shapeInHand(TO_BUILD_SHADERS_EARLY, models).scale(0, 0, 0);
}
