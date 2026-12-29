import type { ReactNode } from "react";

import type { ArrangedPiece } from "../../../lib/arrangement.ts";
import { newPiece } from "../../../lib/plan/furniture/new-piece.ts";
import type { Units } from "../../../lib/plan/units.ts";
import type { PoseStore } from "../../stage/pose-store.ts";
import { Switch } from "../../Switch.tsx";
import type { Home } from "../home.ts";
import { FoundCount } from "./FoundCount.tsx";
import { PieceTile } from "./PieceTile.tsx";
import { ShelfList } from "./ShelfList.tsx";
import type { BrowsingControl, Sorting } from "./use-browsing.ts";
import { useShelves } from "./use-shelves.ts";

type SimplePiecesProps = {
  home: Home;
  poses: PoseStore;
  units: Units;
  browsing: BrowsingControl;
  coming: ArrangedPiece | null;
  onPoint: (piece: ArrangedPiece) => void;
  onPick: (piece: ArrangedPiece, isPointed: boolean) => void;
};

const SORTINGS: { value: Sorting; label: string }[] = [
  { value: "room", label: "By room" },
  { value: "type", label: "By type" },
];

export function SimplePieces(props: SimplePiecesProps): ReactNode {
  const { home, poses, units, browsing, coming, onPoint, onPick } = props;
  const { sorting, shelves, shown, here, query, found, open, sortBy, search } = useShelves(home, poses, browsing);
  const inHand = coming?.kind === "simple" ? coming.type : null;
  return (
    <div className="simple-pieces">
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
      <FoundCount query={query.trim()} amount={found} />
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
                onPoint={() => onPoint(newPiece(type))}
                onPick={(byPointer) => onPick(newPiece(type), byPointer)}
              />
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
