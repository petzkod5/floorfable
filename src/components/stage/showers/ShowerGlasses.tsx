import { invalidate } from "@react-three/fiber";
import { memo, useEffect, useMemo } from "react";
import type { ReactNode } from "react";
import type { Group } from "three";

import type { ShownPiece } from "../../../lib/plan/furniture/catalog.ts";
import type { PieceMoves } from "../piece-moves.ts";
import type { RiseRef } from "../rise.ts";
import { useRise } from "../use-rise.ts";
import { ShowerGlass } from "./shower-glass.ts";

type ShowerGlassesProps = {
  pieces: ShownPiece[];
  rise: RiseRef;
  floor: number | undefined;
  moves: PieceMoves | undefined;
};

export const ShowerGlasses = memo<ShowerGlassesProps>(ShowerGlassesView);

function ShowerGlassesView({ pieces, rise, floor, moves }: ShowerGlassesProps): ReactNode {
  const all = useRise<Group>(rise);
  const placed = useMemo(
    () =>
      pieces.flatMap((piece, index) =>
        piece.type === "fitted-shower" ? [{ index, glass: new ShowerGlass(piece) }] : [],
      ),
    [pieces],
  );

  useEffect(
    () => () => {
      for (const { glass } of placed) {
        glass.geometry.dispose();
      }
    },
    [placed],
  );
  useEffect(
    () =>
      moves?.subscribe((move) => {
        const moved = move.floor === floor ? placed.find(({ index }) => index === move.index) : undefined;
        moved?.glass.moveTo(move, move.isHidden);
        invalidate();
      }),
    [moves, floor, placed],
  );

  return (
    <group ref={all}>
      {placed.map(({ index, glass }) => (
        <primitive key={index} object={glass} />
      ))}
    </group>
  );
}
