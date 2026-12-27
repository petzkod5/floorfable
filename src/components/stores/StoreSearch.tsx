import type { ReactNode } from "react";

import { countFilters } from "./store-filters.ts";
import type { StoreFilters } from "./store-filters.ts";

type StoreSearchProps = {
  filters: StoreFilters;
  filtersId: string;
  isFiltering: boolean;
  onSearch: (query: string) => void;
  onShowFilters: (isFiltering: boolean) => void;
};

export function StoreSearch(props: StoreSearchProps): ReactNode {
  const { filters, filtersId, isFiltering, onSearch, onShowFilters } = props;
  const count = countFilters(filters);
  return (
    <div className="add-top">
      <input
        type="search"
        aria-label="Search the stores"
        placeholder="Search the stores"
        value={filters.query}
        onChange={({ target }) => onSearch(target.value)}
      />
      <button
        type="button"
        className="quiet"
        aria-expanded={isFiltering}
        aria-controls={filtersId}
        onClick={() => onShowFilters(!isFiltering)}
      >
        {count > 0 ? `Filters (${count})` : "Filters"}
      </button>
    </div>
  );
}
