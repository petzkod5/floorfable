import { useState } from "react";

import type { ArrangedPiece } from "../../../lib/arrangement.ts";
import type { ViewMode } from "../../stage/view-mode.ts";
import type { Home } from "../home.ts";

type Whereabouts = { floor: number; mode: ViewMode };
type Here = Whereabouts & { home: Home; isChoosing: boolean };
type Held = Whereabouts & { piece: ArrangedPiece; takenIn: Home | null };
export type NewPieces = {
  coming: ArrangedPiece | null;
  taken: ArrangedPiece | null;
  added: string | null;
  carry: (piece: ArrangedPiece | null, on: Whereabouts | null) => void;
  take: (piece: ArrangedPiece) => void;
  remember: (id: string) => void;
};

export function useNewPieces(here: Here | null): NewPieces {
  const [held, setHeld] = useState<Held | null>(null);
  const [added, setAdded] = useState<string | null>(null);
  const inHand = held && here && mayStayInHand(held, here) ? held : null;
  if (held !== inHand) {
    setHeld(inHand);
  }
  if (added !== null && here?.mode !== "plan") {
    setAdded(null);
  }
  return {
    ...sortedOut(inHand),
    added,
    carry: (next, on) => setHeld(next && on ? { piece: next, takenIn: null, ...on } : null),
    take: (next) => setHeld(here && { piece: { ...next }, takenIn: here.home, floor: here.floor, mode: here.mode }),
    remember: setAdded,
  };
}

function sortedOut(held: Held | null): Pick<NewPieces, "coming" | "taken"> {
  const piece = held?.piece ?? null;
  return held?.takenIn ? { coming: null, taken: piece } : { coming: piece, taken: null };
}

function isSameHome(first: Home, second: Home): boolean {
  return first.house === second.house && first.paint === second.paint && first.flooring === second.flooring;
}

function mayStayInHand({ takenIn, floor, mode }: Held, { home, isChoosing, ...here }: Here): boolean {
  const isUndisturbed = !takenIn || (!isChoosing && isSameHome(takenIn, home));
  return isUndisturbed && floor === here.floor && mode === here.mode;
}
