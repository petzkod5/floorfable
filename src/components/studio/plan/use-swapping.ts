import { useState } from "react";

import type { ArrangedPiece } from "../../../lib/arrangement.ts";
import { floorToArrange } from "../../../lib/house/floor-to-arrange.ts";
import { pieceOn } from "../../../lib/plan/furniture/arrange.ts";
import { asSentence, describeEdit } from "../../../lib/plan/furniture/describe-arranging.ts";
import type { OpenPanel } from "../dock/use-open-panel.ts";
import type { Home } from "../home.ts";
import { arrangeOn } from "./arrange-on.ts";
import type { ArrangeOptions } from "./arrange-on.ts";

type SwappingOptions = ArrangeOptions & { panel: OpenPanel; canArrange: boolean };
export type Swapping = {
  swapping: ArrangedPiece | null;
  swapped: ArrangedPiece | null;
  onSwap: (piece: ArrangedPiece) => void;
  onSwapIn: (piece: ArrangedPiece) => void;
  onKeep: () => void;
};

export function useSwapping({ homes, panel, canArrange, units, say }: SwappingOptions): Swapping {
  const { home, mode, latest } = homes;
  const [wanted, setWanted] = useState<{ id: string; floor: number } | null>(null);
  const [swapped, setSwapped] = useState<ArrangedPiece | null>(null);
  const canSwap = canArrange && mode !== "model" && panel.name === "add" && wanted?.floor === home.shown;
  const swapping = canSwap ? findPiece(home, wanted.id) : null;
  if (wanted && !swapping) {
    setWanted(null);
  }

  function swapIn(piece: ArrangedPiece): void {
    const now = latest();
    const level = now.shown === null ? undefined : now.house.levels[now.shown];
    if (!swapping || !level) {
      return;
    }
    const edit = { kind: "swap", id: swapping.id, piece } as const;
    const words = describeEdit(edit, floorToArrange(now.house, level), units);
    if (arrangeOn({ homes: { ...homes, home: now }, units, say })?.(edit) === true) {
      panel.close();
      setSwapped(mode === "walk" ? piece : null);
      say(asSentence(words));
    }
  }

  return {
    swapping,
    swapped,
    onSwap: ({ id }) => {
      if (home.shown !== null) {
        setWanted({ id, floor: home.shown });
        panel.open("add");
      }
    },
    onSwapIn: swapIn,
    onKeep: panel.close,
  };
}

function findPiece({ house, shown }: Home, id: string): ArrangedPiece | null {
  const level = shown === null ? undefined : house.levels[shown];
  return level ? pieceOn(floorToArrange(house, level), id) : null;
}
