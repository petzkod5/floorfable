import { useMemo, useRef } from "react";

import type { PaintTarget } from "../../../lib/plan/paint/coats.ts";
import type { Decorating, Editing } from "./editing.ts";

export function useEditing(decorating: Decorating | undefined, isPaused: boolean): Editing | null {
  const aimedAt = useRef<PaintTarget | null>(null);
  return useMemo(() => {
    if (isPaused || !decorating?.editor) {
      return null;
    }
    const { editor, choice, onChoice } = decorating;
    return { editor, choice, aimedAt, onChoice };
  }, [decorating, isPaused]);
}
