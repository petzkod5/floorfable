import { useMemo, useState } from "react";

import type { Plan, Room } from "../../../lib/plan/model.ts";
import { addCoat, colorAt } from "../../../lib/plan/paint/coats.ts";
import type { Coat, PaintColor, PaintSpot, PaintTarget } from "../../../lib/plan/paint/coats.ts";
import { findSurfaces } from "../../../lib/plan/paint/surfaces.ts";
import type { Surface } from "../../../lib/plan/paint/surfaces.ts";
import type { Decorating, Editor, Paint } from "../../stage/edit/editing.ts";

export type Paints = {
  coats: Coat[];
  surfaces: Surface[];
  inHand: Paint | null;
  decorating: Decorating;
  setCoats: (coats: Coat[]) => void;
  take: (paint: Paint | null) => void;
  undo: () => void;
};

export function usePaints(plan: Plan, isEditing: boolean): Paints {
  const [coats, setCoats] = useState<Coat[]>([]);
  const [inHand, setInHand] = useState<Paint | null>(null);
  const surfaces = useMemo(() => findSurfaces(plan), [plan]);

  const decorating = useMemo<Decorating>(() => {
    const layCoat = (at: PaintSpot, color: PaintColor): void => setCoats((now) => addCoat(now, { ...at, color }));
    const editor: Editor = {
      paint: inHand,
      canUndo: coats.length > 0,
      onPick: (picked, firstCoatOn) => {
        setInHand(picked);
        if (firstCoatOn) {
          layCoat(firstCoatOn, picked.color);
        }
      },
      onPaint: (at) => {
        if (inHand) {
          layCoat(at, inHand.color);
        }
      },
      onUndo: () => setCoats((now) => now.slice(0, -1)),
      onPutAway: () => setInHand(null),
    };
    return { coats, editor: isEditing ? editor : null };
  }, [coats, inHand, isEditing]);

  return {
    coats,
    surfaces,
    inHand,
    decorating,
    setCoats,
    take: setInHand,
    undo: () => setCoats((now) => now.slice(0, -1)),
  };
}

export function wallsIn(surfaces: Surface[], { name }: Room): PaintTarget[] {
  return surfaces.filter((surface) => surface.name === `${name} wall`);
}

export function coatAll(coats: Coat[], targets: PaintTarget[], color: PaintColor): Coat[] {
  let painted = coats;
  for (const { at } of targets) {
    painted = addCoat(painted, { ...at, color });
  }
  return painted;
}

export function mainColor(coats: Coat[], targets: PaintTarget[]): PaintColor {
  const colors = targets.map(({ at }) => colorAt(coats, at)).filter((color) => color !== null);
  const [most] = colors.toSorted((first, second) => countOf(colors, second) - countOf(colors, first));
  return most ?? null;
}

function countOf(colors: string[], wanted: string): number {
  return colors.filter((color) => color === wanted).length;
}
