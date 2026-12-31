import { invalidate } from "@react-three/fiber";
import { useEffect, useMemo } from "react";
import type { ReactNode } from "react";

import type { ShownPiece } from "../../../lib/plan/furniture/catalog.ts";
import type { MirrorMaterial } from "../mirror-material.ts";
import type { PieceMoves } from "../piece-moves.ts";
import { CabinetMirror } from "./cabinet-mirror.ts";

type CabinetMirrorsProps = {
  pieces: ShownPiece[];
  silver: MirrorMaterial;
  floor?: number | undefined;
  moves?: PieceMoves | undefined;
};

export function CabinetMirrors({ pieces, silver, floor, moves }: CabinetMirrorsProps): ReactNode {
  const placed = useMemo(
    () =>
      pieces.flatMap((piece, index) =>
        piece.type === "cabinet" && piece.cabinet === "medicine"
          ? [{ index, mirror: new CabinetMirror(piece, silver) }]
          : [],
      ),
    [pieces, silver],
  );

  useEffect(
    () => () => {
      for (const { mirror } of placed) {
        mirror.disposeShapes();
      }
    },
    [placed],
  );
  useEffect(
    () =>
      moves?.subscribe((move) => {
        const moved = move.floor === floor ? placed.find(({ index }) => index === move.index) : undefined;
        moved?.mirror.moveTo(move);
        invalidate();
      }),
    [moves, floor, placed],
  );

  return placed.map(({ index, mirror }) => <primitive key={index} object={mirror} />);
}
