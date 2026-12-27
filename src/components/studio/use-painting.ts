import { useMemo, useState } from "react";

import { surfaceId } from "../../lib/home/paint-surfaces.ts";
import type { House } from "../../lib/house/house.ts";
import type { PaintColor, PaintTarget } from "../../lib/plan/paint/coats.ts";
import { describeCoat } from "../../lib/plan/paint/describe-coat.ts";
import { CHOOSING_COLOR, isAsking } from "../stage/edit/editing.ts";
import type { Choice, Decorating, Editor, Paint } from "../stage/edit/editing.ts";
import type { OpenPanel } from "./dock/use-open-panel.ts";
import type { HomeEdit } from "./home-history.ts";
import type { Homes } from "./use-homes.ts";

export type Painting = {
  isOn: boolean;
  decorating: Decorating;
  toggle: () => void;
  stopChoosing: () => void;
  stopAsking: () => void;
};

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

  const editor = useMemo<Editor>(
    () => ({
      isOn,
      paint,
      onPick: (picked, firstCoatOn) => {
        setIsOn(true);
        setPaint(picked);
        if (firstCoatOn) {
          edit(newCoat(house, firstCoatOn, picked.color));
        }
      },
      onPaint: (target) => {
        if (paint) {
          edit(newCoat(house, target, paint.color));
        }
      },
      onPutAway: () => {
        setIsOn(false);
        setPaint(null);
        setChoice(null);
      },
    }),
    [house, isOn, paint, edit],
  );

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

  return {
    isOn,
    decorating,
    toggle,
    stopChoosing: () => setChoice(null),
    stopAsking: () => setChoice((now) => (isAsking(now) ? null : now)),
  };
}

function newCoat(house: House, target: PaintTarget, color: PaintColor): HomeEdit {
  const storey = target.at.storey ?? 0;
  const plan = house.levels.find((level) => level.storey === storey)?.plan ?? house.ground.plan;
  const words = describeCoat(target, color, plan);
  const input = { floor: storey, surfaces: [surfaceId(target.at)] };
  return color === null ? { name: "remove-paint", input, words } : { name: "paint", input: { ...input, color }, words };
}
