import { useState } from "react";

import { floorToArrange } from "../../../lib/house/floor-to-arrange.ts";
import { FIRST_STYLE } from "../../../lib/plan/furniture/cabinets.ts";
import type { CabinetStyle } from "../../../lib/plan/furniture/cabinets.ts";
import { withBacksplash } from "../../../lib/plan/furniture/countertops.ts";
import type { Arranging } from "../../stage/plan/arranging.ts";
import type { Home } from "../home.ts";

export type CabinetStyleControl = { last: CabinetStyle; remember: (style: CabinetStyle) => void };

export function useCabinetStyle(home: Home): CabinetStyleControl {
  const [chosen, setChosen] = useState<CabinetStyle | null>(null);
  return { last: chosen ?? styleOnFloor(home) ?? FIRST_STYLE, remember: setChosen };
}

export function rememberingStyle(
  arranging: Arranging | null,
  { last, remember }: CabinetStyleControl,
): Arranging | null {
  return (
    arranging && {
      ...arranging,
      onArrange: (edit) => {
        const isDone = arranging.onArrange(edit);
        if (isDone && edit.kind === "restyle" && (edit.look.style ?? edit.look.backsplash) !== undefined) {
          const style = { ...last, ...edit.look.style };
          remember({
            ...style,
            countertop: withBacksplash(style.countertop, edit.look.backsplash, last.countertop),
          });
        }
        return isDone;
      },
    }
  );
}

function styleOnFloor({ house, shown }: Home): CabinetStyle | null {
  const level = shown === null ? undefined : house.levels[shown];
  const cabinets = level ? floorToArrange(house, level).onShow.pieces.filter((piece) => piece.kind === "cabinet") : [];
  const last = cabinets.findLast(({ type }) => type !== "medicine") ?? cabinets.at(-1);
  return last?.style ?? null;
}
