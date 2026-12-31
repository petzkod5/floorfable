import { useCallback, useEffect, useRef, useState } from "react";
import type { RefObject } from "react";

import type { Change, Refusal } from "../../lib/actions/action.ts";
import type { Home as SavedHome } from "../../lib/home/home.ts";
import { addStepOfMessage, describeStep, editHome, openHome, redoStep, undoStep } from "./home-history.ts";
import type { HomeEdit, HomeHistory } from "./home-history.ts";
import { keepShown } from "./home.ts";
import type { Home } from "./home.ts";
import { replaceUnlessChanged } from "./late-answers.ts";
import type { Autosave } from "./saving/autosave.ts";
import type { View, Work } from "./saving/work.ts";

type HomeDetails = Partial<Pick<Home, "title" | "shown">>;
export type OpenedHome = {
  home: Home;
  saved: { id: string; revision: number; view: View } | null;
  newId?: string;
  isUnkept?: boolean;
  isPlanFirst?: boolean;
};
export type HistoryControl = {
  history: HomeHistory;
  latest: () => Home;
  edit: (edit: HomeEdit) => Refusal | null;
  takeFrom: (message: string, after: SavedHome, change: Pick<Change, "words" | "storey">) => void;
  adjust: (change: (now: Home) => HomeDetails) => void;
  open: (opened: OpenedHome) => void;
  undo: () => string | null;
  redo: () => string | null;
};

export function useHomeHistory(autosave: Autosave<Work>): HistoryControl {
  const [history, setHistory] = useState(() => openHome(autosave.work.home));
  const latest = useRef(history);

  const show = useCallback(
    (next: HomeHistory) => {
      latest.current = next;
      setHistory(next);
      autosave.change({ ...autosave.work, home: next.home });
    },
    [autosave],
  );

  const edit = useCallback(
    (next: HomeEdit) => {
      const { history: after, refusal } = editHome(latest.current, next);
      if (!refusal) {
        show(after);
      }
      return refusal;
    },
    [show],
  );
  const takeFrom = useTakingFrom(latest, show);
  const adjust = useCallback(
    (change: (now: Home) => HomeDetails) => {
      const { home } = latest.current;
      show({ ...latest.current, home: { ...home, ...change(home) } });
    },
    [show],
  );

  useTitleOfCopy(autosave, adjust);

  function open({ home, saved, newId, isUnkept = false }: OpenedHome): void {
    latest.current = openHome(home);
    setHistory(latest.current);
    if (saved) {
      autosave.openSaved({ home, view: saved.view }, { id: saved.id, revision: saved.revision });
    } else if (isUnkept) {
      autosave.openUnkept({ home, view: autosave.work.view }, newId);
    } else {
      autosave.openNew({ home, view: autosave.work.view }, newId);
    }
  }

  function undo(): string | null {
    const { home, past } = latest.current;
    const step = past.at(-1);
    show(undoStep(latest.current));
    return step ? `Undone: ${describeStep(step, home)}` : null;
  }

  function redo(): string | null {
    const { home, future } = latest.current;
    const step = future.at(-1);
    show(redoStep(latest.current));
    return step ? `Redone: ${describeStep(step, home)}` : null;
  }

  return { history, latest: () => latest.current.home, edit, takeFrom, adjust, open, undo, redo };
}

function useTitleOfCopy(autosave: Autosave<Work>, adjust: HistoryControl["adjust"]): void {
  useEffect(
    () =>
      autosave.whenCopying((before, after) =>
        adjust(({ title }) => ({ title: replaceUnlessChanged(title, before.home.title, after.home.title) })),
      ),
    [autosave, adjust],
  );
}

function useTakingFrom(latest: RefObject<HomeHistory>, show: (next: HomeHistory) => void): HistoryControl["takeFrom"] {
  return useCallback(
    (message, after, { words, storey }) => {
      const next = { ...keepShown(latest.current.home, after), title: after.title };
      show(addStepOfMessage(latest.current, next, { words, storey, message }));
    },
    [latest, show],
  );
}
