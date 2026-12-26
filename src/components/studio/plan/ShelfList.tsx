import type { ReactNode } from "react";

import type { Shelf } from "../../../lib/plan/furniture/shelves.ts";

type ShelfListProps = { shelves: Shelf[]; shown: Shelf | null; here: Shelf | null; onOpen: (shelf: Shelf) => void };

export function ShelfList({ shelves, shown, here, onOpen }: ShelfListProps): ReactNode {
  return (
    <ul className="shelf-list">
      {shelves.map((shelf) => (
        <li key={shelf.name}>
          <button type="button" aria-current={shelf === shown} onClick={() => onOpen(shelf)}>
            {shelf.name}
            {shelf === here && (
              <span className="here">
                <span className="sr-only">, suggested for this room</span>
              </span>
            )}
          </button>
        </li>
      ))}
    </ul>
  );
}
