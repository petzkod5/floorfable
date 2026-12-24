import { useMemo, useState } from "react";
import type { Dispatch, SetStateAction } from "react";

import type { RoofPlan } from "../../lib/house/roof-plan.ts";
import type { Destination } from "../stage/destination.ts";
import { createPoseStore } from "../stage/pose-store.ts";
import type { PoseStore } from "../stage/pose-store.ts";
import type { ViewMode } from "../stage/view-mode.ts";
import { describeRoofChange } from "./describe-roof-change.ts";
import { picturesIn } from "./home-history.ts";
import type { HomeEdit, HomeHistory } from "./home-history.ts";
import { groundFloor, withRoof } from "./home.ts";
import type { Building, Home } from "./home.ts";
import { useHomeHistory } from "./use-home-history.ts";
import type { HistoryControl, HomeDetails } from "./use-home-history.ts";
import { useObjectUrls } from "./use-object-urls.ts";

export type ShownHome = Pick<HistoryControl, "edit" | "undo" | "redo"> & {
  home: Home;
  canUndo: boolean;
  canRedo: boolean;
  building: Building | null;
  mode: ViewMode;
  destination: Destination | null;
  poses: PoseStore;
  changeMode: (mode: ViewMode) => void;
  goToRoom: (destination: Destination) => void;
  changeFloor: (floor: number | null) => void;
  changeRoof: (roof: RoofPlan) => void;
  changeDetails: (id: string, details: Pick<HomeDetails, "title" | "saved">) => void;
  editFromAbove: (edit: HomeEdit) => void;
  openFromAbove: (home: Home) => void;
  setBuilding: Dispatch<SetStateAction<Building | null>>;
  createUrl: (picture: Blob) => string;
};

export function useShownHome(): ShownHome {
  const { history, edit, adjust, open, undo, redo } = useHomeHistory();
  const { home } = history;
  const [building, setBuilding] = useState<Building | null>(null);
  const [mode, setMode] = useState<ViewMode>("model");
  const [destination, setDestination] = useState<Destination | null>(null);
  const poses = useMemo(() => createPoseStore(), []);
  const createUrl = useObjectUrls(useMemo(() => findUrlsInUse(history, building), [history, building]));

  function lookFromAbove(): void {
    setMode("model");
    setDestination(null);
    poses.clear();
  }

  function changeMode(next: ViewMode): void {
    setMode(next);
    setDestination(null);
    if (next === "walk") {
      adjust((now) => ({ shown: now.shown ?? groundFloor(now) }));
    }
  }

  function goToRoom({ floor, room }: Destination): void {
    adjust(() => ({ shown: floor }));
    setMode("walk");
    setDestination({ floor, room });
  }

  return {
    home,
    canUndo: history.past.length > 0,
    canRedo: history.future.length > 0,
    building,
    mode,
    destination,
    poses,
    edit,
    undo,
    redo,
    changeMode,
    goToRoom,
    changeFloor: (shown) => adjust(() => ({ shown })),
    changeRoof: (roof) =>
      edit({ words: describeRoofChange(home.roof, roof), storey: null, apply: (now) => withRoof(now, roof) }),
    changeDetails: (id, details) => adjust((now) => (now.id === id ? details : {})),
    editFromAbove: (next) => {
      edit(next);
      lookFromAbove();
    },
    openFromAbove: (opened) => {
      open(opened);
      lookFromAbove();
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
