import { useState } from "react";

import type { ShownPiece } from "../../../lib/plan/furniture/catalog.ts";
import type { Spot } from "../../../lib/plan/geometry.ts";
import type { Prototype } from "../shared/use-prototype.ts";
import { arrangementOf, changePiece, removePiece } from "./arrange.ts";

type Selection = {
  selected: string | null;
  piece: ShownPiece | null;
  select: (id: string | null) => void;
  move: (id: string, at: Spot) => void;
  turn: () => void;
  remove: () => void;
};

const EIGHTH = Math.PI / 4;

export function useSelection({ pieces, arrangement, setArrangement }: Prototype): Selection {
  const [selected, setSelected] = useState<string | null>(null);
  const piece = selected === null ? null : (pieces[Number(selected)] ?? null);
  const now = arrangementOf(pieces, arrangement);
  return {
    selected,
    piece,
    select: setSelected,
    move: (id, at) => setArrangement(changePiece(now, id, { at })),
    turn: () => {
      if (piece && selected !== null) {
        setArrangement(changePiece(now, selected, { angle: piece.angle + EIGHTH }));
      }
    },
    remove: () => {
      if (selected !== null) {
        setArrangement(removePiece(now, selected));
        setSelected(null);
      }
    },
  };
}
