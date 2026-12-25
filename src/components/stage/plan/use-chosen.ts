import { useState } from "react";

import type { ArrangedPiece } from "../../../lib/arrangement.ts";
import { pieceOn } from "../../../lib/plan/furniture/arrange.ts";
import type { FloorToArrange } from "../../../lib/plan/furniture/arrange.ts";
import type { Arranging } from "./arranging.ts";

type ChoosingOptions = { floor: FloorToArrange; index: number; arranging: Arranging | null };
type Chosen = { piece: ArrangedPiece | null; choose: (id: string | null) => void };

export function useChosen({ floor, index, arranging }: ChoosingOptions): Chosen {
  const [chosen, setChosen] = useState<{ index: number; id: string } | null>(null);
  const added = useNews(arranging?.added ?? null);
  if (chosen && arranging?.coming) {
    setChosen(null);
  }
  if (added !== null) {
    setChosen({ index, id: added });
  }
  return {
    piece: arranging && chosen?.index === index ? pieceOn(floor, chosen.id) : null,
    choose: (id) => setChosen(id === null ? null : { index, id }),
  };
}

function useNews(id: string | null): string | null {
  const [known, setKnown] = useState<string | null>(null);
  if (id === null || id === known) {
    return null;
  }
  setKnown(id);
  return id;
}
