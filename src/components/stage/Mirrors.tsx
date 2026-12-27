import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef, useState } from "react";
import type { ReactNode } from "react";
import type { Group, Material } from "three";

import type { ShownPiece } from "../../lib/plan/furniture/catalog.ts";
import { mirrorsOver } from "../../lib/plan/mirrors.ts";
import type { WallMirror } from "../../lib/plan/mirrors.ts";
import type { Plan } from "../../lib/plan/model.ts";
import { drawnHeight, lowestRise } from "../../lib/plan/rise.ts";
import { withKeys } from "../../lib/with-keys.ts";
import { useMeasuredMaterial } from "./indoor-light/use-measured-material.ts";
import { MirrorMaterial } from "./mirror-material.ts";
import type { PieceMove, PieceMoves } from "./piece-moves.ts";
import type { RiseRef } from "./rise.ts";

type MirrorsProps = { plan: Plan; pieces: ShownPiece[]; rise: RiseRef; floor?: number; moves?: PieceMoves };
type MirrorProps = { mirror: WallMirror; silver: MirrorMaterial; frame: Material };
type Moved = { pieces: ShownPiece[]; move: PieceMove };

const FRAME_COLOR = "#34312d";
const FRAME_WIDTH = 0.012;
const FRAME_DEPTH = 0.012;
const SILVER_DEPTH = 0.008;

export function Mirrors({ plan, pieces, rise, floor, moves }: MirrorsProps): ReactNode {
  const all = useRef<Group>(null);
  const silver = useMemo(() => new MirrorMaterial(), []);
  const frame = useMeasuredMaterial({ color: FRAME_COLOR, roughness: 0.5 });
  const nowAt = useMovedPieces(pieces, floor, moves);
  const mirrors = useMemo(() => mirrorsOver(plan, nowAt), [plan, nowAt]);
  useEffect(() => () => silver.dispose(), [silver]);
  useFrame(() => {
    const share = lowestRise(rise.current.seconds);
    if (all.current) {
      all.current.visible = share > 0;
      all.current.scale.setY(drawnHeight(share));
    }
  });
  return (
    <group ref={all}>
      {withKeys(mirrors, ({ at }) => `${at.x},${at.z}`).map(({ key, item: mirror }) => (
        <Mirror key={key} mirror={mirror} silver={silver} frame={frame} />
      ))}
    </group>
  );
}

function Mirror({ mirror, silver, frame }: MirrorProps): ReactNode {
  const { at, angle, width, bottom, top } = mirror;
  const height = top - bottom;
  return (
    <group position={[at.x, (bottom + top) / 2, at.z]} rotation-y={angle}>
      <mesh position-z={FRAME_DEPTH / 2} material={frame} receiveShadow>
        <boxGeometry args={[width + FRAME_WIDTH * 2, height + FRAME_WIDTH * 2, FRAME_DEPTH]} />
      </mesh>
      <mesh position-z={FRAME_DEPTH + SILVER_DEPTH / 2} material={silver}>
        <boxGeometry args={[width, height, SILVER_DEPTH]} />
      </mesh>
    </group>
  );
}

function useMovedPieces(pieces: ShownPiece[], floor?: number, moves?: PieceMoves): ShownPiece[] {
  const [moved, setMoved] = useState<Moved | null>(null);
  useEffect(
    () =>
      moves?.subscribe((move) => {
        if (move.floor === floor && pieces[move.index]?.type === "washbasin") {
          setMoved({ pieces, move });
        }
      }),
    [moves, floor, pieces],
  );
  return useMemo(() => {
    if (moved?.pieces !== pieces) {
      return pieces;
    }
    const { index, at, angle, isHidden } = moved.move;
    if (isHidden === true) {
      return pieces.filter((_, place) => place !== index);
    }
    return pieces.map((piece, place) => (place === index ? { ...piece, at, angle } : piece));
  }, [pieces, moved]);
}
