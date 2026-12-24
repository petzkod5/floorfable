import { useMemo, useState } from "react";

import { addCoat } from "../../lib/plan/paint/coats.ts";
import type { PaintColor, PaintSpot } from "../../lib/plan/paint/coats.ts";
import type { Decorating, Editor, Paint } from "../stage/edit/editing.ts";
import type { Homes } from "./use-homes.ts";

type HomeEditor = { decorating: Decorating; toggle: () => void };

export function useEditor({ home, changeHome }: Pick<Homes, "home" | "changeHome">): HomeEditor {
  const [isEditing, setIsEditing] = useState(false);
  const [paint, setPaint] = useState<Paint | null>(null);
  const { src, paint: coats } = home;

  const decorating = useMemo<Decorating>(() => {
    const layCoat = (at: PaintSpot, color: PaintColor): void =>
      changeHome(src, { paint: addCoat(coats, { ...at, color }) });
    const editor: Editor = {
      paint,
      canUndo: coats.length > 0,
      onPick: (picked, firstCoatOn) => {
        setPaint(picked);
        if (firstCoatOn) {
          layCoat(firstCoatOn, picked.color);
        }
      },
      onPaint: (at) => {
        if (paint) {
          layCoat(at, paint.color);
        }
      },
      onUndo: () => changeHome(src, { paint: coats.slice(0, -1) }),
      onPutAway: () => setPaint(null),
    };
    return { coats, editor: isEditing ? editor : null };
  }, [src, coats, paint, isEditing, changeHome]);

  function toggle(): void {
    setIsEditing(!isEditing);
    setPaint(null);
  }

  return { decorating, toggle };
}
