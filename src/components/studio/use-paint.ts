import { useMemo, useState } from "react";

import { FIRST_PAINT } from "../../lib/paint-colors.ts";
import { addCoat } from "../../lib/plan/paint/coats.ts";
import type { PaintColor } from "../../lib/plan/paint/coats.ts";
import type { Decorating } from "../stage/decorating.ts";
import type { Homes } from "./use-homes.ts";

type Paint = {
  isPainting: boolean;
  color: PaintColor;
  decorating: Decorating;
  canUndo: boolean;
  toggle: () => void;
  pick: (color: PaintColor) => void;
  undo: () => void;
};

export function usePaint({ home, changeHome }: Pick<Homes, "home" | "changeHome">): Paint {
  const [isPainting, setIsPainting] = useState(false);
  const [color, setColor] = useState<PaintColor>(FIRST_PAINT);
  const { src, paint: coats } = home;

  const decorating = useMemo<Decorating>(() => {
    const onPaint = ({ x, z }: { x: number; z: number }): void =>
      changeHome(src, { paint: addCoat(coats, { x, z, color }) });
    return { coats, painter: isPainting ? { color, onPaint } : null };
  }, [src, coats, color, isPainting, changeHome]);

  return {
    isPainting,
    color,
    decorating,
    canUndo: coats.length > 0,
    toggle: () => setIsPainting((now) => !now),
    pick: setColor,
    undo: () => changeHome(src, { paint: coats.slice(0, -1) }),
  };
}
