import { useState } from "react";

import type { ArrangedPiece } from "../../../lib/arrangement.ts";
import type { Appliance } from "../../../lib/plan/furniture/appliances.ts";
import type { Cabinet } from "../../../lib/plan/furniture/cabinets.ts";
import { shelfForRoom } from "../../../lib/plan/furniture/shelves.ts";
import type { Shelf } from "../../../lib/plan/furniture/shelves.ts";
import type { Shower } from "../../../lib/plan/furniture/showers.ts";
import type { ViewMode } from "../../stage/view-mode.ts";
import { filtersLike } from "../../stores/store-filters.ts";
import type { StoreBrowsing } from "../../stores/store-filters.ts";
import type { Homes } from "../use-homes.ts";
import { roomOnShow } from "./room-on-show.ts";

export const SOURCES = ["simple", "cabinets", "appliances", "bathroom", "stores"] as const;
export type Source = (typeof SOURCES)[number];
export type Sorting = "room" | "type";
export type Browsing = StoreBrowsing & {
  source: Source;
  sorting: Sorting;
  shelf: Shelf | null;
  query: string;
  cabinet: Cabinet | null;
  bathroomKind: "cabinet" | "shower";
  bathroomCabinet: Cabinet | null;
  appliance: Appliance | null;
  shower: Shower | null;
};
export type BrowsingControl = { now: Browsing; change: (changed: Partial<Browsing>) => void };

type Window = { isOpen: boolean; swapping: ArrangedPiece | null };

export function useBrowsing({ home, mode, poses }: Homes, { isOpen, swapping }: Window): BrowsingControl {
  const [source, setSource] = useState<Source>("simple");
  const toSwap = useVisit(swapping?.id ?? "", startWith(swapping, sourceFor(swapping)));
  const { now, change } = useVisit(nameVisit(mode, isOpen && !swapping), startWith(null, source));
  if (swapping) {
    return toSwap;
  }
  if (isOpen && mode === "walk" && isFollowingYou(now)) {
    change({ shelf: shelfWhereYouAre(home, poses) });
  }
  return {
    now: { ...now, source },
    change: (changed) => {
      setSource(changed.source ?? source);
      change(changed);
    },
  };
}

function shelfWhereYouAre(home: Homes["home"], poses: Homes["poses"]): Shelf | null {
  return shelfForRoom(roomOnShow(home, poses.get()?.room ?? null)?.kind);
}

function useVisit(visit: string, start: Browsing): BrowsingControl {
  const [visited, setVisited] = useState({ visit, now: start });
  if (visited.visit !== visit) {
    setVisited({ visit, now: start });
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

function sourceFor(swapping: ArrangedPiece | null): Source {
  if (swapping?.kind === "appliance") {
    return "appliances";
  }
  if (swapping?.kind === "fitted-shower") {
    return "bathroom";
  }
  if (swapping?.kind === "cabinet") {
    return isForBathroom(swapping) ? "bathroom" : "cabinets";
  }
  return "stores";
}

function isForBathroom({ type }: Cabinet): boolean {
  return type === "vanity" || type === "medicine";
}

function kitchenLike(swapping: ArrangedPiece | null): Pick<Browsing, "cabinet" | "appliance"> {
  return {
    cabinet: swapping?.kind === "cabinet" && !isForBathroom(swapping) ? swapping : null,
    appliance: swapping?.kind === "appliance" ? swapping : null,
  };
}

function bathroomLike(swapping: ArrangedPiece | null): Pick<Browsing, "bathroomKind" | "bathroomCabinet" | "shower"> {
  const shower = swapping?.kind === "fitted-shower" ? swapping : null;
  return {
    bathroomKind: shower ? "shower" : "cabinet",
    bathroomCabinet: swapping?.kind === "cabinet" && isForBathroom(swapping) ? swapping : null,
    shower,
  };
}

function startWith(swapping: ArrangedPiece | null, source: Source): Browsing {
  return {
    source,
    sorting: "room",
    shelf: null,
    query: "",
    ...kitchenLike(swapping),
    ...bathroomLike(swapping),
    filters: filtersLike(swapping),
    isFiltering: false,
    opened: null,
  };
}
