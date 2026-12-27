import { useState } from "react";

import type { ArrangedPiece } from "../../../lib/arrangement.ts";
import type { ViewMode } from "../../stage/view-mode.ts";

type Whereabouts = { floor: number; mode: ViewMode };
type NewPieces = {
  coming: ArrangedPiece | null;
  added: string | null;
  carry: (piece: ArrangedPiece | null, on: Whereabouts | null) => void;
  remember: (id: string) => void;
};

export function useNewPieces(here: Whereabouts | null): NewPieces {
  const [held, setHeld] = useState<(Whereabouts & { piece: ArrangedPiece }) | null>(null);
  const [added, setAdded] = useState<string | null>(null);
  const isInHand = held !== null && held.floor === here?.floor && held.mode === here.mode;
  if (held && !isInHand) {
    setHeld(null);
  }
  if (added !== null && here?.mode !== "plan") {
    setAdded(null);
  }
  return {
    coming: isInHand ? held.piece : null,
    added,
    carry: (piece, on) => setHeld(piece && on ? { piece, ...on } : null),
    remember: setAdded,
  };
}
