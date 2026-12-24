import { useState } from "react";
import type { ReactNode } from "react";

import { useAdmin } from "../AdminWorld.tsx";
import { describePerson, ROLE_NAMES } from "../words.ts";
import type { Person } from "../world.ts";
import table from "./table.module.css";

type PeopleTableProps = { chosenId: string | null; onChoose: (id: string) => void };
type Filter = "Everyone" | "Admins" | "Blocked" | "Emergency exceptions";

const FILTERS: Record<Filter, (person: Person) => boolean> = {
  Everyone: () => true,
  Admins: ({ role }) => role !== "member",
  Blocked: ({ isBlocked }) => isBlocked,
  "Emergency exceptions": ({ role, staysIn }) => role === "super" || staysIn,
};
const FILTER_NAMES = ["Everyone", "Admins", "Blocked", "Emergency exceptions"] as const;

export function PeopleTable({ chosenId, onChoose }: PeopleTableProps): ReactNode {
  const { world } = useAdmin();
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<Filter>("Everyone");
  const people = world.people.filter((person) => FILTERS[filter](person) && person.email.includes(search.trim()));

  return (
    <>
      <header className={table["head"]}>
        <h1>People</h1>
        <input
          type="search"
          aria-label="Search by email"
          placeholder="Search by email"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
        />
      </header>
      <div className={table["filters"]}>
        {FILTER_NAMES.map((name) => (
          <button key={name} type="button" aria-pressed={filter === name} onClick={() => setFilter(name)}>
            {name}
          </button>
        ))}
      </div>
      <div className={table["scroll"]}>
        <table>
          <thead>
            <tr>
              <th>Email</th>
              <th>Role</th>
              <th>Status</th>
              <th>Fables</th>
            </tr>
          </thead>
          <tbody>
            {people.map((person) => (
              <tr key={person.id} data-chosen={person.id === chosenId || undefined}>
                <td>
                  <button type="button" onClick={() => onChoose(person.id)}>
                    {person.email}
                  </button>
                </td>
                <td>{ROLE_NAMES[person.role]}</td>
                <td data-blocked={person.isBlocked || undefined}>{describePerson(world, person)}</td>
                <td>{person.fables}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {people.length === 0 && <p className={table["empty"]}>Nobody matches.</p>}
    </>
  );
}
