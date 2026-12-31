import type { CostOfMonth, Costs, ListedPerson } from "../../lib/people.ts";

export type Month = keyof Costs;
export type PeopleOrder = "email" | Month;
export type PeopleFilter = { label: string; keeps: (person: ListedPerson) => boolean };
export type PeopleSearch = { search: string; filter: PeopleFilter };

export const PEOPLE_FILTERS: [PeopleFilter, ...PeopleFilter[]] = [
  { label: "Everyone", keeps: () => true },
  { label: "Admins", keeps: ({ role }) => role !== "user" },
  { label: "Blocked", keeps: ({ isBlocked }) => isBlocked },
  { label: "Emergency exceptions", keeps: ({ isException }) => isException },
  { label: "Left out of Usage", keeps: ({ isLeftOut }) => isLeftOut },
];

export function findPeople(people: ListedPerson[], { search, filter }: PeopleSearch): ListedPerson[] {
  const wanted = search.trim().toLowerCase();
  return people.filter((person) => filter.keeps(person) && person.email.toLowerCase().includes(wanted));
}

export function sortPeople(people: ListedPerson[], order: PeopleOrder): ListedPerson[] {
  return order === "email"
    ? people
    : people.toSorted((one, other) => compareCosts(other.costs[order], one.costs[order]));
}

function compareCosts(one: CostOfMonth, other: CostOfMonth): number {
  return one.dollars - other.dollars || one.withoutPrice - other.withoutPrice;
}
