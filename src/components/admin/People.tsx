import { useCallback, useRef, useState } from "react";
import type { ReactNode } from "react";

import { loadPeople } from "./admin-api.ts";
import { count } from "./describe-invite.ts";
import { findPeople, PEOPLE_FILTERS } from "./people-filters.ts";
import { PeopleFinder } from "./PeopleFinder.tsx";
import { PeopleTable } from "./PeopleTable.tsx";
import { PersonDetails } from "./PersonDetails.tsx";
import type { PageProps } from "./sections.ts";
import { useLoaded } from "./use-loaded.ts";

import "./people.css";

export function People({ me, settings }: PageProps): ReactNode {
  const { loaded, loadProblem, reload } = useLoaded(loadPeople);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState(PEOPLE_FILTERS[0]);
  const [chosenId, setChosenId] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);
  const outcome = useRef<HTMLParagraphElement>(null);
  const shown = findPeople(loaded?.data ?? [], filter, search);
  const chosen = loaded?.data.find(({ id }) => id === chosenId);
  const close = useCallback(() => setChosenId(null), []);

  function choose(id: string): void {
    setChosenId(id);
    setDone(null);
  }

  return (
    <>
      <main className="desk-main">
        <PeopleFinder
          search={search}
          filter={filter}
          found={loaded ? count(shown.length, "account") : "Loading…"}
          onSearch={setSearch}
          onFilter={setFilter}
        />
        {loadProblem !== null && (
          <p className="desk-problem" role="alert">
            {loadProblem}
          </p>
        )}
        <p ref={outcome} className="desk-done" role="status" tabIndex={-1}>
          {done}
        </p>
        {loaded && <PeopleTable people={shown} loadedAt={loaded.loadedAt} chosenId={chosenId} onChoose={choose} />}
      </main>
      {loaded && chosen && (
        <PersonDetails
          key={chosen.id}
          me={me}
          person={chosen}
          settings={settings}
          loadedAt={loaded.loadedAt}
          whenGone={outcome}
          onClose={close}
          onChanged={(change) => {
            setDone(change);
            reload();
          }}
        />
      )}
    </>
  );
}
