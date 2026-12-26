import { useState } from "react";

import { largestRoom } from "../../lib/house/level.ts";
import { itemAt } from "../../lib/item-at.ts";
import type { Destination } from "../stage/destination.ts";
import { createPoseStore } from "../stage/pose-store.ts";
import type { PoseStore } from "../stage/pose-store.ts";
import type { ViewMode } from "../stage/view-mode.ts";
import { groundFloor } from "./home.ts";
import type { Home } from "./home.ts";

export type ViewModeControl = {
  mode: ViewMode;
  restarts: number;
  destination: Destination | null;
  poses: PoseStore;
  changeMode: (mode: ViewMode) => void;
  goToRoom: (destination: Destination, inside: ViewMode) => void;
  look: (view: OpeningView) => void;
  stopHeading: () => void;
};
export type OpeningView = Pick<ViewModeControl, "mode" | "poses">;

export function fromAbove(): OpeningView {
  return { mode: "model", poses: createPoseStore() };
}

export function useViewMode(home: Home, showFloor: (floor: number) => void): ViewModeControl {
  const [mode, setMode] = useState<ViewMode>("model");
  const [restarts, setRestarts] = useState(0);
  const [destination, setDestination] = useState<Destination | null>(null);
  const [poses, setPoses] = useState(createPoseStore);
  const forgetPlace = (): void => setPoses(createPoseStore());

  function look(view: OpeningView): void {
    setMode(view.mode);
    setDestination(null);
    setPoses(view.poses);
  }

  function changeMode(next: ViewMode): void {
    if (next === "model") {
      setRestarts(mode === "model" ? restarts + 1 : restarts);
      setMode(next);
      setDestination(null);
      return;
    }
    const floor = home.shown ?? groundFloor(home);
    const hasPlace = poses.placeIn(home.house)?.floor === floor;
    if (!hasPlace || (next === "walk" && mode === "model")) {
      forgetPlace();
    }
    const room = next === "plan" && !hasPlace ? largestRoom(itemAt(home.house.levels, floor)) : null;
    goInside(next, floor, room);
  }

  function goToRoom({ floor, room }: Destination, inside: ViewMode): void {
    if (mode === "model") {
      forgetPlace();
    }
    goInside(mode === "plan" ? "plan" : inside, floor, room);
  }

  function goInside(next: ViewMode, floor: number, room: number | null): void {
    showFloor(floor);
    setMode(next);
    setDestination(room === null ? null : { floor, room });
  }

  return { mode, restarts, destination, poses, changeMode, goToRoom, look, stopHeading: () => setDestination(null) };
}
