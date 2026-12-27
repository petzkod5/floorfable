import type { ReactNode } from "react";

import type { ListedPerson, PeopleReply } from "../../lib/people.ts";
import { CostLine } from "./CostLine.tsx";
import { nameMonths } from "./describe-cost.ts";
import { sortPeople } from "./people-filters.ts";
import type { PeopleOrder } from "./people-filters.ts";
import { PeopleTable } from "./PeopleTable.tsx";
import type { Loaded } from "./use-loaded.ts";

type PeopleListProps = {
  loaded: Loaded<PeopleReply>;
  shown: ListedPerson[];
  order: PeopleOrder;
  chosenId: string | null;
  onOrder: (order: PeopleOrder) => void;
  onChoose: (id: string) => void;
};

export function PeopleList({ loaded, shown, order, chosenId, onOrder, onChoose }: PeopleListProps): ReactNode {
  const months = nameMonths(loaded.data.month);
  const month = order === "lastMonth" ? "lastMonth" : "thisMonth";
  return (
    <>
      <CostLine costs={loaded.data.costs} months={months} order={order} onOrder={onOrder} />
      <PeopleTable
        people={sortPeople(shown, order)}
        month={month}
        monthName={months[month]}
        loadedAt={loaded.loadedAt}
        chosenId={chosenId}
        onChoose={onChoose}
      />
    </>
  );
}
