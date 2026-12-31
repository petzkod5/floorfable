import { useCallback, useRef, useState } from "react";
import type { ReactNode } from "react";

import type { ListedPerson } from "../../lib/people.ts";
import { loadPeople } from "./admin-api.ts";
import { ChangeLine } from "./ChangeLine.tsx";
import { count } from "./describe-invite.ts";
import { findPeople, PEOPLE_FILTERS } from "./people-filters.ts";
import type { PeopleOrder, PeopleSearch } from "./people-filters.ts";
import { PeopleFinder } from "./PeopleFinder.tsx";
import { PeopleList } from "./PeopleList.tsx";
import { PersonDetails } from "./PersonDetails.tsx";
import type { PageProps } from "./sections.ts";
import { TryAgain } from "./TryAgain.tsx";
import { useLoaded } from "./use-loaded.ts";

import "./people.css";

export function People({ me, settings, change }: PageProps): ReactNode {
  const { loaded, loadProblem, isOutdated, reload } = useLoaded(loadPeople, change.finished);
  const [wanted, setWanted] = useState<PeopleSearch>({ search: "", filter: PEOPLE_FILTERS[0] });
  const [order, setOrder] = useState<PeopleOrder>("email");
  const [chosenId, setChosenId] = useState<string | null>(null);
  const [noteBefore, setNoteBefore] = useState(change.note);
  const outcome = useRef<HTMLParagraphElement>(null);
  const shown = findPeople(loaded?.data.people ?? [], wanted);
  const chosen = shown.find(({ id }) => id === chosenId);
  const close = useCallback(() => setChosenId(null), []);

  if (chosenId !== null && !chosen) {
    setChosenId(null);
  }

  function choose(id: string): void {
    setChosenId(id);
    setNoteBefore(change.note);
  }

  return (
    <>
      <main className="desk-main">
        <PeopleFinder
          search={wanted.search}
          filter={wanted.filter}
          found={describeFound(loaded && shown, loadProblem !== null)}
          onSearch={(search) => setWanted({ ...wanted, search })}
          onFilter={(filter) => setWanted({ ...wanted, filter })}
        />
        <ChangeLine ref={outcome} note={change.note} />
        {loadProblem !== null && (
          <TryAgain problem={`The list couldn't be loaded. ${loadProblem}`} heir=".desk-done" onTry={reload} />
        )}
        {loaded && (
          <PeopleList
            loaded={loaded}
            shown={shown}
            wanted={wanted}
            order={order}
            chosenId={chosenId}
            onOrder={setOrder}
            onChoose={choose}
          />
        )}
      </main>
      {loaded && chosen && (
        <PersonDetails
          key={chosen.id}
          me={me}
          person={chosen}
          settings={settings}
          loaded={loaded}
          isOutdated={isOutdated}
          change={change}
          noteBefore={noteBefore}
          whenGone={outcome}
          onClose={close}
        />
      )}
    </>
  );
}

function describeFound(shown: ListedPerson[] | null, hasFailed: boolean): string {
  if (hasFailed) {
    return "";
  }
  return shown ? count(shown.length, "account") : "Loading…";
}
