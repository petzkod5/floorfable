import { useMemo, useState } from "react";

import { addCoat } from "../../lib/plan/paint/coats.ts";
import type { PaintColor, PaintTarget } from "../../lib/plan/paint/coats.ts";
import { describeCoat } from "../../lib/plan/paint/describe-coat.ts";
import { CHOOSING_COLOR } from "../stage/edit/editing.ts";
import type { Choice, Decorating, Editor, Paint } from "../stage/edit/editing.ts";
import type { OpenPanel } from "./dock/use-open-panel.ts";
import type { Homes } from "./use-homes.ts";

export type Painting = { isOn: boolean; decorating: Decorating; toggle: () => void; stopChoosing: () => void };

export function usePainting({ home, mode, edit }: Homes, panel: OpenPanel): Painting {
  const [isOn, setIsOn] = useState(false);
  const [paint, setPaint] = useState<Paint | null>(null);
  const [choice, setChoice] = useState<Choice | null>(null);
  const { house, paint: coats } = home;
  const { name: openPanel, close: closePanel } = panel;
  const canEdit = mode === "walk" || (mode === "model" && isOn);

  if (openPanel !== null && choice) {
    setChoice(null);
  }

  const editor = useMemo<Editor>(() => {
    const layCoat = (target: PaintTarget, color: PaintColor): void => {
      const storey = target.at.storey ?? 0;
      const plan = house.levels.find((level) => level.storey === storey)?.plan ?? house.ground.plan;
      edit({
        words: describeCoat(target, color, plan),
        storey,
        apply: (now) => ({ ...now, paint: addCoat(now.paint, { ...target.at, color }) }),
      });
    };
    return {
      isOn,
      paint,
      onPick: (picked, firstCoatOn) => {
        setIsOn(true);
        setPaint(picked);
        if (firstCoatOn) {
          layCoat(firstCoatOn, picked.color);
        }
      },
      onPaint: (target) => {
        if (paint) {
          layCoat(target, paint.color);
        }
      },
      onPutAway: () => {
        setIsOn(false);
        setPaint(null);
      },
    };
  }, [house, isOn, paint, edit]);

  const decorating = useMemo<Decorating>(() => {
    const onChoice = (next: Choice | null): void => {
      setChoice(next);
      if (next) {
        closePanel();
      }
    };
    return { coats, editor: canEdit ? editor : null, choice, onChoice };
  }, [coats, canEdit, editor, choice, closePanel]);

  function toggle(): void {
    setIsOn(!isOn);
    setPaint(null);
    decorating.onChoice(isOn ? null : CHOOSING_COLOR);
  }

  return { isOn, decorating, toggle, stopChoosing: () => setChoice(null) };
}
