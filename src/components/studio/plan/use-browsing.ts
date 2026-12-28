import { useState } from "react";

import type { ArrangedPiece } from "../../../lib/arrangement.ts";
import type { Cabinet } from "../../../lib/plan/furniture/cabinets.ts";
import { shelfForRoom } from "../../../lib/plan/furniture/shelves.ts";
import type { Shelf } from "../../../lib/plan/furniture/shelves.ts";
import type { ViewMode } from "../../stage/view-mode.ts";
import { filtersLike } from "../../stores/store-filters.ts";
import type { StoreBrowsing } from "../../stores/store-filters.ts";
import type { Homes } from "../use-homes.ts";
import { roomOnShow } from "./room-on-show.ts";

export type Source = "simple" | "cabinets" | "stores";
export type Sorting = "room" | "type";
export type Browsing = StoreBrowsing & {
  source: Source;
  sorting: Sorting;
  shelf: Shelf | null;
  query: string;
  cabinet: Cabinet | null;
};
export type BrowsingControl = { now: Browsing; change: (changed: Partial<Browsing>) => void };

type Window = { isOpen: boolean; swapping: ArrangedPiece | null };

export function useBrowsing({ home, mode, poses }: Homes, { isOpen, swapping }: Window): BrowsingControl {
  const toSwap = useVisit(swapping?.id ?? "", swapping);
  const toAdd = useVisit(nameVisit(mode, isOpen && !swapping), null);
  if (swapping) {
    return toSwap;
  }
  if (isOpen && mode === "walk" && isFollowingYou(toAdd.now)) {
    toAdd.change({ shelf: shelfWhereYouAre(home, poses) });
  }
  return toAdd;
}

function shelfWhereYouAre(home: Homes["home"], poses: Homes["poses"]): Shelf | null {
  return shelfForRoom(roomOnShow(home, poses.get()?.room ?? null)?.kind);
}

function useVisit(visit: string, swapping: ArrangedPiece | null): BrowsingControl {
  const [visited, setVisited] = useState(() => ({ visit, now: startWith(swapping) }));
  if (visited.visit !== visit) {
    setVisited({ visit, now: startWith(swapping) });
  }
  return {
    now: visited.now,
    change: (changed) => setVisited((before) => ({ ...before, now: { ...before.now, ...changed } })),
  };
}

function nameVisit(mode: ViewMode, isOpen: boolean): string {
  if (mode === "walk") {
    return mode;
  }
  return isOpen ? "open" : "closed";
}

function isFollowingYou({ sorting, shelf }: Browsing): boolean {
  return sorting === "room" && shelf === null;
}

function startWith(swapping: ArrangedPiece | null): Browsing {
  return {
    source: "simple",
    sorting: "room",
    shelf: null,
    query: "",
    cabinet: swapping?.kind === "cabinet" ? swapping : null,
    filters: filtersLike(swapping),
    isFiltering: false,
    opened: null,
  };
}
