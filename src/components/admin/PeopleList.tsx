import type { ReactNode } from "react";

import type { ListedPerson, PeopleReply } from "../../lib/people.ts";
import { CostLine } from "./CostLine.tsx";
import { nameMonths } from "./describe-cost.ts";
import { isDoubleClick, noteButtonsChanged } from "./double-click.ts";
import { MorePeople } from "./MorePeople.tsx";
import { sortPeople } from "./people-filters.ts";
import type { PeopleOrder, PeopleSearch } from "./people-filters.ts";
import { PeopleTable } from "./PeopleTable.tsx";
import { useFirstRows } from "./use-first-rows.ts";
import type { Loaded } from "./use-loaded.ts";

type PeopleListProps = {
  loaded: Loaded<PeopleReply>;
  shown: ListedPerson[];
  wanted: PeopleSearch;
  order: PeopleOrder;
  chosenId: string | null;
  onOrder: (order: PeopleOrder) => void;
  onChoose: (id: string) => void;
};

export function PeopleList({ loaded, shown, wanted, ...props }: PeopleListProps): ReactNode {
  const { order, chosenId, onOrder, onChoose } = props;
  const months = nameMonths(loaded.data.month);
  const month = order === "lastMonth" ? "lastMonth" : "thisMonth";
  const people = sortPeople(shown, order);
  const question = [order, wanted.filter.label, wanted.search].join(" ");
  const { rows, limit, showMore } = useFirstRows({ people, question, chosenId });

  function choose(id: string): void {
    if (!isDoubleClick()) {
      onChoose(id);
    }
  }

  function drawMore(): void {
    noteButtonsChanged();
    showMore();
  }

  return (
    <>
      <CostLine costs={loaded.data.costs} months={months} order={order} onOrder={onOrder} />
      <PeopleTable
        people={rows}
        month={month}
        monthName={months[month]}
        loadedAt={loaded.loadedAt}
        chosenId={chosenId}
        onChoose={choose}
      />
      {rows.length < people.length && (
        <MorePeople key={limit} shown={rows.length} all={people.length} firstNew={limit + 1} onMore={drawMore} />
      )}
    </>
  );
}
