import { useCallback, useMemo, useState } from "react";

import { CHOOSING_COLOR, isAsking } from "../stage/edit/editing.ts";
import type { Choice, Decorating } from "../stage/edit/editing.ts";
import type { OpenPanel } from "./dock/use-open-panel.ts";
import type { Homes } from "./use-homes.ts";
import { usePaintEditor } from "./use-paint-editor.ts";

export type Painting = {
  isOn: boolean;
  decorating: Decorating;
  start: () => void;
  putAway: () => void;
  toggle: () => void;
  stopChoosing: () => void;
  stopAsking: () => void;
};

export function usePainting(homes: Homes, panel: OpenPanel): Painting {
  const [choice, setChoice] = useState<Choice | null>(null);
  const stopChoosing = useCallback(() => setChoice(null), []);
  const { editor, takeBrush } = usePaintEditor(homes, stopChoosing);
  const { home, mode } = homes;
  const { paint: coats } = home;
  const { name: openPanel, close: closePanel } = panel;
  const { isOn, onPutAway } = editor;
  const canEdit = mode === "walk" || (mode === "model" && isOn);

  if (openPanel !== null && choice) {
    setChoice(null);
  }

  const decorating = useMemo<Decorating>(() => {
    const onChoice = (next: Choice | null): void => {
      setChoice(next);
      if (next) {
        closePanel();
      }
    };
    return { coats, editor: canEdit ? editor : null, choice, onChoice };
  }, [coats, canEdit, editor, choice, closePanel]);

  function start(): void {
    takeBrush();
    decorating.onChoice(CHOOSING_COLOR);
  }

  return {
    isOn,
    decorating,
    start,
    putAway: onPutAway,
    toggle: isOn ? onPutAway : start,
    stopChoosing,
    stopAsking: () => setChoice((now) => (isAsking(now) ? null : now)),
  };
}
