import { useMemo, useState } from "react";

import { addCoat } from "../../lib/plan/paint/coats.ts";
import type { PaintColor, PaintSpot } from "../../lib/plan/paint/coats.ts";
import { CHOOSING_COLOR } from "../stage/edit/editing.ts";
import type { Choice, Decorating, Editor, Paint } from "../stage/edit/editing.ts";
import type { Homes } from "./use-homes.ts";

export type Painting = { isOn: boolean; decorating: Decorating; toggle: () => void; stopChoosing: () => void };

export function usePainting({ home, mode, changeHome }: Homes, onChoosing: () => void): Painting {
  const [isOn, setIsOn] = useState(false);
  const [paint, setPaint] = useState<Paint | null>(null);
  const [choice, setChoice] = useState<Choice | null>(null);
  const { id, paint: coats } = home;
  const canEdit = isOn || mode === "walk";

  const editor = useMemo<Editor>(() => {
    const layCoat = (at: PaintSpot, color: PaintColor): void =>
      changeHome(id, { paint: addCoat(coats, { ...at, color }) });
    return {
      isOn,
      paint,
      canUndo: coats.length > 0,
      onPick: (picked, firstCoatOn) => {
        setIsOn(true);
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
      onUndo: () => changeHome(id, { paint: coats.slice(0, -1) }),
      onPutAway: () => {
        setIsOn(false);
        setPaint(null);
      },
    };
  }, [id, coats, isOn, paint, changeHome]);

  const decorating = useMemo<Decorating>(() => {
    const onChoice = (next: Choice | null): void => {
      setChoice(next);
      if (next) {
        onChoosing();
      }
    };
    return { coats, editor: canEdit ? editor : null, choice, onChoice };
  }, [coats, canEdit, editor, choice, onChoosing]);

  function toggle(): void {
    setIsOn(!isOn);
    setPaint(null);
    decorating.onChoice(isOn ? null : CHOOSING_COLOR);
  }

  return { isOn, decorating, toggle, stopChoosing: () => setChoice(null) };
}
