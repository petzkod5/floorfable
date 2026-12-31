import type { ReactNode } from "react";

import type { PeopleReply } from "../../lib/people.ts";
import { describeCost, describeDeleted } from "./describe-cost.ts";
import type { MonthNames } from "./describe-cost.ts";
import type { PeopleOrder } from "./people-filters.ts";

type CostLineProps = {
  costs: PeopleReply["costs"];
  months: MonthNames;
  order: PeopleOrder;
  onOrder: (order: PeopleOrder) => void;
};

export function CostLine({ costs: { everyone, deleted }, months, order, onOrder }: CostLineProps): ReactNode {
  const choices: { value: PeopleOrder; label: string }[] = [
    { value: "email", label: "Email" },
    { value: "thisMonth", label: `Cost in ${months.thisMonth}` },
    { value: "lastMonth", label: `Cost in ${months.lastMonth}` },
  ];

  function choose(wanted: string): void {
    onOrder(choices.find(({ value }) => value === wanted)?.value ?? "email");
  }

  return (
    <div className="desk-costs">
      <p>
        Readings and assistant in {months.thisMonth}: <strong>{describeCost(everyone.thisMonth)}</strong>
        {describeDeleted(deleted.thisMonth)}
      </p>
      <p>
        In {months.lastMonth}: {describeCost(everyone.lastMonth)}
        {describeDeleted(deleted.lastMonth)}
      </p>
      <label>
        Sort by
        <select value={order} onChange={({ target }) => choose(target.value)}>
          {choices.map(({ value, label }) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
      </label>
    </div>
  );
}
