import { useRef } from "react";
import type { ReactNode } from "react";

import { isPointed } from "../../keys.ts";
import { useBorrowedFocus, useLostFocus } from "../../use-borrowed-focus.ts";
import { KindTile } from "./KindTile.tsx";

export type Tile = { name: string; picture: string; isChosen: boolean; onChoose: () => void; onDrag: () => void };
type KindFormProps = {
  label: string;
  tiles: Tile[];
  isSwapping: boolean;
  children: ReactNode;
  onPlace: (byPointer: boolean) => void;
};

export function KindForm({ label, tiles, isSwapping, children, onPlace }: KindFormProps): ReactNode {
  const box = useRef<HTMLDivElement>(null);
  useBorrowedFocus(box, isSwapping);
  useLostFocus(box);
  return (
    <div ref={box} className="cabinets" tabIndex={-1}>
      <ul className="piece-tiles" aria-label={label}>
        {tiles.map(({ name, picture, isChosen, onChoose, onDrag }) => (
          <li key={name}>
            <KindTile name={name} picture={picture} isChosen={isChosen} onChoose={onChoose} onDrag={onDrag} />
          </li>
        ))}
      </ul>
      {children}
      <button type="button" className="primary" onClick={({ nativeEvent }) => onPlace(isPointed(nativeEvent))}>
        {isSwapping ? "Swap it in" : "Place it"}
      </button>
    </div>
  );
}
