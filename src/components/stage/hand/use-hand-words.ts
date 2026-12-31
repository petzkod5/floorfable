import { useState } from "react";

import type { ArrangedPiece } from "../../../lib/arrangement.ts";
import { nameOf } from "../../../lib/plan/furniture/describe-arranging.ts";
import type { Units } from "../../../lib/plan/units.ts";
import { unitsOf } from "./carrying.ts";
import type { Carrying } from "./carrying.ts";

type Spoken = { chosen: string | null; inHand: ArrangedPiece | null; isTaken: boolean; words: string; count: number };
export type SayOfHand = (words: string, inHand: ArrangedPiece | null) => void;

const SILENT: Spoken = { chosen: null, inHand: null, isTaken: false, words: "", count: 0 };

export function useHandWords({ piece, lifted, arranging }: Carrying): { spoken: Spoken; say: SayOfHand } {
  const [spoken, setSpoken] = useState(SILENT);
  const units = unitsOf(arranging);

  function tell({ words, inHand, chosen }: Pick<Spoken, "words" | "inHand" | "chosen">): void {
    setSpoken({ chosen, words, inHand, isTaken: lifted !== null, count: spoken.count + 1 });
  }

  if (spoken.inHand?.id !== piece?.id) {
    tell({
      words: piece ? `The ${nameOf(piece, units)} is in hand` : describeReturn(spoken, units),
      inHand: piece,
      chosen: piece?.id ?? null,
    });
  }
  return { spoken, say: (words, inHand) => tell({ words, inHand, chosen: spoken.chosen }) };
}

function describeReturn({ inHand, isTaken }: Spoken, units: Units): string {
  return inHand && isTaken ? `The ${nameOf(inHand, units)} is back in its place` : "";
}
