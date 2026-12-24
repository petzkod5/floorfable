import { useCallback, useState } from "react";

import { describeStep, editHome, openHome, redoStep, undoStep } from "./home-history.ts";
import type { HomeEdit, HomeHistory } from "./home-history.ts";
import { createSampleHome } from "./home.ts";
import type { Home } from "./home.ts";

export type HomeDetails = Partial<Pick<Home, "title" | "saved" | "shown">>;
export type HistoryControl = {
  history: HomeHistory;
  edit: (edit: HomeEdit) => void;
  adjust: (change: (now: Home) => HomeDetails) => void;
  open: (home: Home) => void;
  undo: () => string | null;
  redo: () => string | null;
};

export function useHomeHistory(): HistoryControl {
  const [history, setHistory] = useState(() => openHome(createSampleHome()));
  const { home, past, future } = history;

  const edit = useCallback((next: HomeEdit) => setHistory((now) => editHome(now, next)), []);

  function undo(): string | null {
    const step = past.at(-1);
    setHistory(undoStep);
    return step ? `Undone: ${describeStep(step, home)}` : null;
  }

  function redo(): string | null {
    const step = future.at(-1);
    setHistory(redoStep);
    return step ? `Redone: ${describeStep(step, home)}` : null;
  }

  return {
    history,
    edit,
    adjust: (change) => setHistory((now) => ({ ...now, home: { ...now.home, ...change(now.home) } })),
    open: (opened) => setHistory(openHome(opened)),
    undo,
    redo,
  };
}
