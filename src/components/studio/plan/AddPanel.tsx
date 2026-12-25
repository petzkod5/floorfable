import type { ReactNode } from "react";

import type { ArrangedPiece } from "../../../lib/arrangement.ts";
import { newPiece } from "../../../lib/plan/furniture/new-piece.ts";
import type { Units } from "../../../lib/plan/units.ts";
import type { PoseStore } from "../../stage/pose-store.ts";
import { Switch } from "../../Switch.tsx";
import type { Home } from "../home.ts";
import { PieceTile } from "./PieceTile.tsx";
import { ShelfList } from "./ShelfList.tsx";
import type { Adding } from "./use-arranging.ts";
import { useShelves } from "./use-shelves.ts";
import type { Sorting } from "./use-shelves.ts";

type AddPanelProps = {
  home: Home;
  poses: PoseStore;
  units: Units;
  coming: ArrangedPiece | null;
  adding: Adding;
};

const SORTINGS: { value: Sorting; label: string }[] = [
  { value: "room", label: "By room" },
  { value: "type", label: "By type" },
];

export function AddPanel({ home, poses, units, coming, adding }: AddPanelProps): ReactNode {
  const { sorting, shelves, shown, here, query, open, sortBy, search } = useShelves(home, poses);
  const inHand = coming?.kind === "simple" ? coming.type : null;

  function pick(piece: ArrangedPiece, byPointer: boolean): void {
    if (byPointer) {
      adding.onPickUp(piece);
    } else {
      adding.onAddNearby(piece, null);
    }
  }

  return (
    <>
      <h2 className="sr-only">Add furniture</h2>
      <div className="add-top">
        <input
          type="search"
          aria-label="Search furniture"
          placeholder="Search"
          value={query}
          onChange={({ target }) => search(target.value)}
        />
        <Switch label="Sort furniture" options={SORTINGS} value={sorting} onChange={sortBy} />
      </div>
      <ShelfList shelves={shelves} shown={shown} here={here} onOpen={open} />
      <div key={shown.name} className="shelf">
        <h3>{shown.name}</h3>
        <ul className="piece-tiles">
          {shown.types.map((type) => (
            <li key={type}>
              <PieceTile
                type={type}
                units={units}
                isInHand={type === inHand}
                onPick={(byPointer) => pick(newPiece(type), byPointer)}
              />
            </li>
          ))}
        </ul>
      </div>
    </>
  );
}
