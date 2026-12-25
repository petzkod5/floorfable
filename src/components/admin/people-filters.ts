import type { ListedPerson } from "../../lib/people.ts";

export type PeopleFilter = { label: string; keeps: (person: ListedPerson) => boolean };

export const PEOPLE_FILTERS: [PeopleFilter, ...PeopleFilter[]] = [
  { label: "Everyone", keeps: () => true },
  { label: "Admins", keeps: ({ role }) => role !== "user" },
  { label: "Blocked", keeps: ({ isBlocked }) => isBlocked },
  { label: "Emergency exceptions", keeps: ({ isException }) => isException },
];

export function findPeople(people: ListedPerson[], { keeps }: PeopleFilter, search: string): ListedPerson[] {
  const wanted = search.trim().toLowerCase();
  return people.filter((person) => keeps(person) && person.email.toLowerCase().includes(wanted));
}
