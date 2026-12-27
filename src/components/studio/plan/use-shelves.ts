import { hasText } from "../../../lib/has-text.ts";
import { itemAt } from "../../../lib/item-at.ts";
import { findFurniture, ROOM_SHELVES, shelfForRoom, TYPE_SHELVES } from "../../../lib/plan/furniture/shelves.ts";
import type { Shelf } from "../../../lib/plan/furniture/shelves.ts";
import type { PoseStore } from "../../stage/pose-store.ts";
import type { Home } from "../home.ts";
import { usePose } from "../walk/use-pose.ts";
import { roomOnShow } from "./room-on-show.ts";
import type { BrowsingControl, Sorting } from "./use-browsing.ts";

type Shelves = {
  sorting: Sorting;
  shelves: Shelf[];
  shown: Shelf;
  here: Shelf | null;
  query: string;
  found: number;
  open: (shelf: Shelf) => void;
  sortBy: (sorting: Sorting) => void;
  search: (query: string) => void;
};

export function useShelves(home: Home, poses: PoseStore, { now, change }: BrowsingControl): Shelves {
  const { sorting, shelf: chosen, query } = now;
  const room = roomOnShow(
    home,
    usePose(poses, (pose) => pose.room),
  );
  const usual = sorting === "room" ? shelfForRoom(room?.kind) : itemAt(TYPE_SHELVES, 0);

  const wanted = query.trim();
  const shown = hasText(wanted) ? found(wanted) : (chosen ?? usual);

  return {
    sorting,
    shelves: sorting === "room" ? ROOM_SHELVES : TYPE_SHELVES,
    shown,
    here: sorting === "room" && room ? usual : null,
    query,
    found: shown.types.length,
    open: (shelf) => change({ shelf, query: "" }),
    sortBy: (next) => change({ sorting: next, shelf: null, query: "" }),
    search: (next) => change({ query: next }),
  };
}

function found(query: string): Shelf {
  const types = findFurniture(query);
  return { name: `${types.length > 0 ? "Found" : "Nothing found"} for “${query}”`, types };
}
