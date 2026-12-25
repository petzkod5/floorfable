import { useState } from "react";

import type { ArrangedPiece } from "../../../lib/arrangement.ts";

type NewPieces = {
  coming: ArrangedPiece | null;
  added: string | null;
  carry: (piece: ArrangedPiece | null, floor: number | null) => void;
  remember: (id: string) => void;
};

export function useNewPieces(floorToFurnish: number | null): NewPieces {
  const [held, setHeld] = useState<{ piece: ArrangedPiece; floor: number } | null>(null);
  const [added, setAdded] = useState<string | null>(null);
  const isInHand = held !== null && held.floor === floorToFurnish;
  if (held && !isInHand) {
    setHeld(null);
  }
  if (added !== null && floorToFurnish === null) {
    setAdded(null);
  }
  return {
    coming: isInHand ? held.piece : null,
    added,
    carry: (piece, floor) => setHeld(piece && floor !== null ? { piece, floor } : null),
    remember: setAdded,
  };
}
