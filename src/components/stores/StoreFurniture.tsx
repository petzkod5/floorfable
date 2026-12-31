import { useId, useRef } from "react";
import type { ReactNode } from "react";

import type { ArrangedPiece } from "../../lib/arrangement.ts";
import type { Units } from "../../lib/plan/units.ts";
import { useBorrowedFocus } from "../use-borrowed-focus.ts";
import { toSearch } from "./store-filters.ts";
import type { StoreBrowsing, StoreFilters } from "./store-filters.ts";
import { StoreDetails } from "./StoreDetails.tsx";
import type { PickProduct } from "./StoreDetails.tsx";
import { StoreFiltersForm } from "./StoreFiltersForm.tsx";
import { StoreResults } from "./StoreResults.tsx";
import { requestStoreCategories } from "./stores-api.ts";
import { StoreSearch } from "./StoreSearch.tsx";
import { useFromStores } from "./use-from-stores.ts";
import { useStoreSearch } from "./use-store-search.ts";

type StoreFurnitureProps = {
  units: Units;
  swapping: ArrangedPiece | null;
  browsing: { now: StoreBrowsing; change: (changed: Partial<StoreBrowsing>) => void };
  onPoint: (piece: ArrangedPiece) => void;
  onPick: PickProduct;
};

export function StoreFurniture(props: StoreFurnitureProps): ReactNode {
  const { units, swapping, browsing, onPoint, onPick } = props;
  const box = useRef<HTMLDivElement>(null);
  const filtersId = useId();
  const { filters, isFiltering, opened } = browsing.now;
  const openedBefore = useRef(opened);
  const found = useStoreSearch(toSearch(filters, units));
  const categories = useFromStores(`categories ${found.attempt}`, requestStoreCategories);
  useBorrowedFocus(box, swapping !== null);

  function change(changed: Partial<StoreFilters>): void {
    browsing.change({ filters: { ...filters, ...changed }, opened: null });
  }

  function goBack(): void {
    if (opened === openedBefore.current) {
      box.current?.focus({ preventScroll: true });
      openedBefore.current = null;
    }
    browsing.change({ opened: null });
  }

  return (
    <div ref={box} className="stores" tabIndex={-1}>
      <StoreSearch
        filters={filters}
        filtersId={filtersId}
        isFiltering={isFiltering}
        onSearch={(query) => change({ query })}
        onShowFilters={(next) => browsing.change({ isFiltering: next })}
      />
      {isFiltering && (
        <StoreFiltersForm
          id={filtersId}
          filters={filters}
          categories={categories}
          units={units}
          onChange={change}
          onTryAgain={() => found.retry()}
        />
      )}
      <StoreResults
        found={found}
        units={units}
        isHidden={opened !== null}
        onPoint={onPoint}
        onOpen={(product) => browsing.change({ opened: product })}
      />
      {opened && (
        <StoreDetails
          key={opened.id}
          product={opened}
          units={units}
          action={swapping ? "Swap it in" : "Place it"}
          onBack={goBack}
          onPick={onPick}
        />
      )}
    </div>
  );
}
