import { useState } from "react";

import { hasText } from "../../../lib/has-text.ts";
import { itemAt } from "../../../lib/item-at.ts";
import { findFurniture, ROOM_SHELVES, shelfForRoom, TYPE_SHELVES } from "../../../lib/plan/furniture/shelves.ts";
import type { Shelf } from "../../../lib/plan/furniture/shelves.ts";
import type { Room } from "../../../lib/plan/model.ts";
import type { PoseStore } from "../../stage/pose-store.ts";
import type { Home } from "../home.ts";
import { usePose } from "../walk/use-pose.ts";

export type Sorting = "room" | "type";
export type Shelves = {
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

export function useShelves(home: Home, poses: PoseStore): Shelves {
  const [sorting, setSorting] = useState<Sorting>("room");
  const [chosen, setChosen] = useState<Shelf | null>(null);
  const [query, setQuery] = useState("");
  const room = roomOnShow(
    home,
    usePose(poses, (pose) => pose.room),
  );
  const usual = sorting === "room" ? shelfForRoom(room?.kind) : itemAt(TYPE_SHELVES, 0);

  const wanted = query.trim();
  const shown = hasText(wanted) ? found(wanted) : (chosen ?? usual);

  function open(shelf: Shelf | null): void {
    setChosen(shelf);
    setQuery("");
  }

  return {
    sorting,
    shelves: sorting === "room" ? ROOM_SHELVES : TYPE_SHELVES,
    shown,
    here: sorting === "room" && room ? usual : null,
    query,
    found: shown.types.length,
    open,
    sortBy: (next) => {
      setSorting(next);
      open(null);
    },
    search: setQuery,
  };
}

function roomOnShow({ house, shown }: Home, room: number | null): Room | undefined {
  const level = shown === null ? undefined : house.levels[shown];
  return room === null ? undefined : level?.placed.rooms[room];
}

function found(query: string): Shelf {
  const types = findFurniture(query);
  return { name: `${types.length > 0 ? "Found" : "Nothing found"} for “${query}”`, types };
}
