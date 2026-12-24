import { useMemo, useState } from "react";
import type { Dispatch, SetStateAction } from "react";

import type { RoofPlan } from "../../lib/house/roof-plan.ts";
import type { Destination } from "../stage/destination.ts";
import { createPoseStore } from "../stage/pose-store.ts";
import type { PoseStore } from "../stage/pose-store.ts";
import type { ViewMode } from "../stage/view-mode.ts";
import { createSampleHome, groundFloor, makeHome } from "./home.ts";
import type { Building, Home } from "./home.ts";
import { useObjectUrls } from "./use-object-urls.ts";

export type HomeChange = Partial<Pick<Home, "title" | "paint" | "saved">>;
export type ShownHome = {
  home: Home;
  building: Building | null;
  mode: ViewMode;
  destination: Destination | null;
  poses: PoseStore;
  changeMode: (mode: ViewMode) => void;
  goToRoom: (destination: Destination) => void;
  changeFloor: (floor: number | null) => void;
  changeRoof: (roof: RoofPlan) => void;
  changeHome: (id: string, change: HomeChange) => void;
  show: (next: (now: Home) => Home) => void;
  setBuilding: Dispatch<SetStateAction<Building | null>>;
  createUrl: (picture: Blob) => string;
};

export function useShownHome(): ShownHome {
  const [home, setHome] = useState(createSampleHome);
  const [building, setBuilding] = useState<Building | null>(null);
  const [mode, setMode] = useState<ViewMode>("model");
  const [destination, setDestination] = useState<Destination | null>(null);
  const poses = useMemo(() => createPoseStore(), []);
  const createUrl = useObjectUrls(useMemo(() => findUrlsInUse(home, building), [home, building]));

  function show(next: (now: Home) => Home): void {
    setHome(next);
    setMode("model");
    setDestination(null);
    poses.clear();
  }

  function changeMode(next: ViewMode): void {
    setMode(next);
    setDestination(null);
    if (next === "walk") {
      setHome((now) => (now.shown === null ? { ...now, shown: groundFloor(now) } : now));
    }
  }

  function goToRoom({ floor, room }: Destination): void {
    setHome((now) => ({ ...now, shown: floor }));
    setMode("walk");
    setDestination({ floor, room });
  }

  return {
    home,
    building,
    mode,
    destination,
    poses,
    changeMode,
    goToRoom,
    changeFloor: (shown) => setHome((now) => ({ ...now, shown })),
    changeRoof: (roof) => setHome((now) => makeHome({ ...now, roof })),
    changeHome: (id, change) => setHome((now) => (now.id === id ? { ...now, ...change } : now)),
    show,
    setBuilding,
    createUrl,
  };
}

function findUrlsInUse(home: Home, building: Building | null): string[] {
  const choices = building?.floors ?? [];
  return [
    ...home.floors.map(({ src }) => src),
    ...choices.map(({ src }) => src),
    ...choices.flatMap(({ floor }) => (floor ? [floor.src] : [])),
  ];
}
