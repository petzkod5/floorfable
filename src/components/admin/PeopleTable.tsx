import type { ReactNode } from "react";

import type { ListedPerson } from "../../lib/people.ts";
import { describeCost } from "./describe-cost.ts";
import { describeStatus, ROLE_NAMES } from "./describe-person.ts";
import type { Month } from "./people-filters.ts";

type PeopleTableProps = {
  people: ListedPerson[];
  month: Month;
  monthName: string;
  loadedAt: number;
  chosenId: string | null;
  onChoose: (id: string) => void;
};

export function PeopleTable({ people, month, monthName, ...props }: PeopleTableProps): ReactNode {
  const { loadedAt, chosenId, onChoose } = props;
  if (people.length === 0) {
    return <p className="desk-empty">Nobody matches.</p>;
  }
  return (
    <table className="desk-table desk-people">
      <thead>
        <tr>
          <th scope="col">Email</th>
          <th scope="col">Role</th>
          <th scope="col">Status</th>
          <th scope="col">Fables</th>
          <th scope="col">Cost in {monthName}</th>
        </tr>
      </thead>
      <tbody>
        {people.map((person) => (
          <tr key={person.id} data-chosen={person.id === chosenId || undefined}>
            <td>
              <button type="button" aria-expanded={person.id === chosenId} onClick={() => onChoose(person.id)}>
                {person.email}
              </button>
            </td>
            <td>{ROLE_NAMES[person.role]}</td>
            <td data-blocked={person.isBlocked || undefined}>{describeStatus(person, loadedAt)}</td>
            <td>{person.fables}</td>
            <td data-paid={person.costs[month].dollars > 0 || undefined}>{describeCost(person.costs[month])}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
