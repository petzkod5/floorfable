import type { ReactNode } from "react";

import { PEOPLE_FILTERS } from "./people-filters.ts";
import type { PeopleFilter } from "./people-filters.ts";

type PeopleFinderProps = {
  search: string;
  filter: PeopleFilter;
  found: string;
  onSearch: (search: string) => void;
  onFilter: (filter: PeopleFilter) => void;
};

export function PeopleFinder({ search, filter, found, onSearch, onFilter }: PeopleFinderProps): ReactNode {
  return (
    <>
      <header className="desk-head">
        <h1>People</h1>
        <input
          type="search"
          className="desk-search"
          aria-label="Search by email"
          placeholder="Search by email"
          autoCapitalize="none"
          autoComplete="off"
          spellCheck={false}
          value={search}
          onChange={(event) => onSearch(event.target.value)}
        />
      </header>
      <div className="desk-filters" role="group" aria-label="Show">
        {PEOPLE_FILTERS.map((other) => (
          <button
            key={other.label}
            type="button"
            aria-pressed={other.label === filter.label}
            onClick={() => onFilter(other)}
          >
            {other.label}
          </button>
        ))}
        <p role="status">{found}</p>
      </div>
    </>
  );
}
