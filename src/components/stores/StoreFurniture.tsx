import { useId, useRef, useState } from "react";
import type { ReactNode } from "react";

import type { ArrangedPiece } from "../../lib/arrangement.ts";
import type { Units } from "../../lib/plan/units.ts";
import type { StoreProduct } from "../../lib/store-furniture.ts";
import { useBorrowedFocus } from "../use-borrowed-focus.ts";
import { countFilters, filtersLike, toSearch } from "./store-filters.ts";
import type { StoreFilters } from "./store-filters.ts";
import { StoreDetails } from "./StoreDetails.tsx";
import type { PickProduct } from "./StoreDetails.tsx";
import { StoreFiltersForm } from "./StoreFiltersForm.tsx";
import { StoreResults } from "./StoreResults.tsx";
import { requestStoreCategories } from "./stores-api.ts";
import { useFromStores } from "./use-from-stores.ts";
import { useStoreSearch } from "./use-store-search.ts";

type StoreFurnitureProps = { units: Units; swapping: ArrangedPiece | null; onPick: PickProduct };

export function StoreFurniture({ units, swapping, onPick }: StoreFurnitureProps): ReactNode {
  const box = useRef<HTMLDivElement>(null);
  const filtersId = useId();
  const [filters, setFilters] = useState(() => filtersLike(swapping));
  const [isFiltering, setIsFiltering] = useState(false);
  const [opened, setOpened] = useState<StoreProduct | null>(null);
  const found = useStoreSearch(toSearch(filters, units));
  const categories = useFromStores(`categories ${found.attempt}`, requestStoreCategories);
  useBorrowedFocus(box, swapping !== null);
  const count = countFilters(filters);

  function change(changed: Partial<StoreFilters>): void {
    setFilters({ ...filters, ...changed });
    setOpened(null);
  }

  return (
    <div ref={box} className="stores" tabIndex={-1}>
      <div className="add-top">
        <input
          type="search"
          aria-label="Search the stores"
          placeholder="Search the stores"
          value={filters.query}
          onChange={({ target }) => change({ query: target.value })}
        />
        <button
          type="button"
          className="store-action"
          aria-expanded={isFiltering}
          aria-controls={filtersId}
          onClick={() => setIsFiltering(!isFiltering)}
        >
          {count > 0 ? `Filters (${count})` : "Filters"}
        </button>
      </div>
      {isFiltering && (
        <StoreFiltersForm
          id={filtersId}
          filters={filters}
          categories={categories.status === "ready" ? categories.data : []}
          units={units}
          onChange={change}
        />
      )}
      <StoreResults found={found} units={units} isHidden={opened !== null} onOpen={setOpened} />
      {opened && (
        <StoreDetails
          key={opened.id}
          product={opened}
          units={units}
          action={swapping ? "Swap it in" : "Place it"}
          onBack={() => setOpened(null)}
          onPick={onPick}
        />
      )}
    </div>
  );
}
