import { useState } from "react";

import type { ArrangedPiece } from "../../../lib/arrangement.ts";
import { shelfForRoom } from "../../../lib/plan/furniture/shelves.ts";
import type { Shelf } from "../../../lib/plan/furniture/shelves.ts";
import type { ViewMode } from "../../stage/view-mode.ts";
import { filtersLike } from "../../stores/store-filters.ts";
import type { StoreBrowsing } from "../../stores/store-filters.ts";
import type { Homes } from "../use-homes.ts";
import { roomOnShow } from "./room-on-show.ts";

export type Source = "simple" | "stores";
export type Sorting = "room" | "type";
export type Browsing = StoreBrowsing & { source: Source; sorting: Sorting; shelf: Shelf | null; query: string };
export type BrowsingControl = { now: Browsing; change: (changed: Partial<Browsing>) => void };

type Window = { isOpen: boolean; swapping: ArrangedPiece | null };

export function useBrowsing({ home, mode, poses }: Homes, { isOpen, swapping }: Window): BrowsingControl {
  const visit = nameVisit(mode, { isOpen, swapping });
  const [visited, setVisited] = useState(() => ({ visit, now: startWith(swapping) }));
  const { now } = visited;

  function change(changed: Partial<Browsing>): void {
    setVisited((before) => ({ ...before, now: { ...before.now, ...changed } }));
  }

  if (visited.visit !== visit) {
    setVisited({ visit, now: startWith(swapping) });
  } else if (isOpen && mode === "walk" && isFollowingYou(now)) {
    change({ shelf: shelfForRoom(roomOnShow(home, poses.get()?.room ?? null)?.kind) });
  }
  return { now, change };
}

function nameVisit(mode: ViewMode, { isOpen, swapping }: Window): string {
  if (mode === "walk") {
    return mode;
  }
  return isOpen ? `open ${swapping?.id ?? ""}` : "closed";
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
    filters: filtersLike(swapping),
    isFiltering: false,
    opened: null,
  };
}
