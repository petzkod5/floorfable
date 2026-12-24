import { useMemo, useState } from "react";

import type { Room } from "../../../lib/plan/model.ts";
import type { PaintColor } from "../../../lib/plan/paint/coats.ts";
import type { Paint } from "../../stage/edit/editing.ts";
import { coatAll, mainColor, wallsIn } from "../shared/use-paints.ts";
import type { Prototype } from "../shared/use-prototype.ts";

type TriedPaint = {
  color: PaintColor;
  seen: Prototype;
  tryOut: (paint: Paint | null) => void;
  lay: (color: PaintColor) => void;
};

export function useTriedPaint(prototype: Prototype, room: Room | null): TriedPaint {
  const { surfaces, coats, setCoats, decorating } = prototype;
  const [trying, setTrying] = useState<Paint | null>(null);
  const walls = useMemo(() => (room ? wallsIn(surfaces, room) : []), [surfaces, room]);
  const shownCoats = useMemo(() => (trying ? coatAll(coats, walls, trying.color) : coats), [coats, walls, trying]);
  const shownDecorating = useMemo(() => ({ ...decorating, coats: shownCoats }), [decorating, shownCoats]);
  return {
    color: mainColor(shownCoats, walls),
    seen: { ...prototype, coats: shownCoats, decorating: shownDecorating },
    tryOut: setTrying,
    lay: (color) => setCoats(coatAll(coats, walls, color)),
  };
}
