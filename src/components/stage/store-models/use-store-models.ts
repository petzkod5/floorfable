import { useEffect, useMemo, useSyncExternalStore } from "react";

import type { ShownPiece } from "../../../lib/plan/furniture/catalog.ts";
import { useSession } from "../../account/use-session.ts";
import { ModelLibrary } from "./model-library.ts";
import type { StoreModels } from "./store-model.ts";

const BETWEEN_NAMES = "\n";

export function useStoreModels(pieces: ShownPiece[][], isWanted: boolean): { library: ModelLibrary; own: StoreModels } {
  const { isSignedIn } = useSession();
  const library = useMemo(() => new ModelLibrary(), []);
  const own = useSyncExternalStore(library.subscribe, library.get, library.get);
  const products = useMemo(() => productsIn(pieces).join(BETWEEN_NAMES), [pieces]);

  useEffect(() => () => library.close(), [library]);
  useEffect(() => {
    if (isSignedIn && isWanted) {
      library.follow(products === "" ? [] : products.split(BETWEEN_NAMES));
    }
  }, [library, products, isSignedIn, isWanted]);

  return { library, own };
}

function productsIn(pieces: ShownPiece[][]): string[] {
  const products = pieces.flat().flatMap((piece) => (piece.type === "product" ? [piece.productId] : []));
  return [...new Set(products)].toSorted();
}
