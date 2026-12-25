import { useMemo, useState } from "react";
import type { Dispatch, SetStateAction } from "react";

import type { RoofPlan } from "../../lib/house/roof-plan.ts";
import { lastViewOf } from "../fables/last-views.ts";
import { describeRoofChange } from "./describe-roof-change.ts";
import { picturesIn } from "./home-history.ts";
import type { HomeEdit, HomeHistory } from "./home-history.ts";
import { withRoof } from "./home.ts";
import type { Building, Home } from "./home.ts";
import { findView } from "./last-view.ts";
import type { Autosave } from "./saving/autosave.ts";
import type { Work } from "./saving/work.ts";
import { useHomeHistory } from "./use-home-history.ts";
import type { HistoryControl, OpenedHome } from "./use-home-history.ts";
import { useLastView } from "./use-last-view.ts";
import { useObjectUrls } from "./use-object-urls.ts";
import { fromAbove, useViewMode } from "./use-view-mode.ts";
import type { ViewModeControl } from "./use-view-mode.ts";

type InView = Omit<ViewModeControl, "look">;
export type ShownHome = Pick<HistoryControl, "latest" | "edit" | "undo" | "redo"> &
  InView & {
    home: Home;
    canUndo: boolean;
    canRedo: boolean;
    building: Building | null;
    idForReading: () => string | null;
    changeFloor: (floor: number | null) => void;
    changeRoof: (roof: RoofPlan) => void;
    rename: (title: string) => void;
    editFromAbove: (edit: HomeEdit) => void;
    openHome: (opened: OpenedHome) => void;
    setBuilding: Dispatch<SetStateAction<Building | null>>;
    createUrl: (picture: Blob) => string;
  };

export function useShownHome(autosave: Autosave<Work>): ShownHome {
  const { history, latest, edit, adjust, open, undo, redo } = useHomeHistory(autosave);
  const { home } = history;
  const [building, setBuilding] = useState<Building | null>(null);
  const { look, ...inView } = useViewMode(home, (shown) => adjust(() => ({ shown })));
  const { mode, poses } = inView;
  const keepView = useLastView(autosave, { house: home.house, floor: home.shown, mode, poses });
  const createUrl = useObjectUrls(useMemo(() => findUrlsInUse(history, building), [history, building]));

  return {
    home,
    canUndo: history.past.length > 0,
    canRedo: history.future.length > 0,
    building,
    ...inView,
    latest,
    idForReading: () => autosave.idForReading,
    edit,
    undo,
    redo,
    changeFloor: (shown) => adjust(() => ({ shown })),
    changeRoof: (roof) =>
      edit({ words: describeRoofChange(home.roof, roof), storey: null, apply: (now) => withRoof(now, roof) }),
    rename: (title) => adjust(() => ({ title })),
    editFromAbove: (next) => {
      edit(next);
      look(fromAbove());
    },
    openHome: ({ home: next, saved }) => {
      keepView();
      const lastView = saved && lastViewOf(saved.id);
      const found = lastView && findView(lastView, next.house);
      open({ home: found ? { ...next, shown: found.floor } : next, saved });
      look(found ?? fromAbove());
    },
    setBuilding,
    createUrl,
  };
}

function findUrlsInUse(history: HomeHistory, building: Building | null): string[] {
  const choices = building?.floors ?? [];
  return [
    ...picturesIn(history),
    ...choices.map(({ src }) => src),
    ...choices.flatMap(({ floor }) => (floor ? [floor.src] : [])),
  ];
}
