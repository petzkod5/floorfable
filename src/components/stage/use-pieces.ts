import { useEffect, useMemo, useState } from "react";

import { bareHouse } from "../../lib/house/furnish-house.ts";
import type { House } from "../../lib/house/house.ts";
import type { ShownPiece } from "../../lib/plan/furniture/catalog.ts";
import { placeFurniture } from "./furniture-placer/place-furniture.ts";

type Layout = { of: string; pieces: ShownPiece[][] };

export function usePieces(house: House): ShownPiece[][] | null {
  const bare = useMemo(() => bareHouse(house), [house]);
  const description = useMemo(() => JSON.stringify(bare), [bare]);
  const [layout, setLayout] = useState<Layout | null>(null);
  const pieces = layout?.of === description ? layout.pieces : null;
  const isMissing = pieces === null;

  useEffect(() => {
    if (!isMissing) {
      return;
    }
    const leaving = new AbortController();
    async function place(): Promise<void> {
      const placed = await placeFurniture(bare, leaving.signal);
      if (placed && !leaving.signal.aborted) {
        setLayout({ of: description, pieces: placed });
      }
    }
    void place();
    return () => leaving.abort();
  }, [isMissing, bare, description]);

  return pieces;
}
