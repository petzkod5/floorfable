import { useState } from "react";

import type { ArrangedPiece } from "../../../lib/arrangement.ts";
import { nameOf } from "../../../lib/plan/furniture/describe-arranging.ts";
import type { Carrying } from "./carrying.ts";

type Spoken = { chosen: string | null; inHand: ArrangedPiece | null; isTaken: boolean; words: string; count: number };
export type SayOfHand = (words: string, inHand: ArrangedPiece | null) => void;

const SILENT: Spoken = { chosen: null, inHand: null, isTaken: false, words: "", count: 0 };

export function useHandWords({ piece, lifted }: Carrying): { spoken: Spoken; say: SayOfHand } {
  const [spoken, setSpoken] = useState(SILENT);

  function tell({ words, inHand, chosen }: Pick<Spoken, "words" | "inHand" | "chosen">): void {
    setSpoken({ chosen, words, inHand, isTaken: lifted !== null, count: spoken.count + 1 });
  }

  if (spoken.inHand?.id !== piece?.id) {
    tell({
      words: piece ? `The ${nameOf(piece)} is in hand` : describeReturn(spoken),
      inHand: piece,
      chosen: piece?.id ?? null,
    });
  }
  return { spoken, say: (words, inHand) => tell({ words, inHand, chosen: spoken.chosen }) };
}

function describeReturn({ inHand, isTaken }: Spoken): string {
  return inHand && isTaken ? `The ${nameOf(inHand)} is back in its place` : "";
}
