import { cancelInvite, deletePerson, sendInvite, setAdmin, setBlocked, setStaysIn } from "./changes.ts";
import type { Change } from "./changes.ts";
import { mayManage, mayRunAccess, stateOf } from "./rules.ts";
import { count } from "./words.ts";
import type { Invite, Person, World } from "./world.ts";

export type Question = { title: string; body: string; button: string; toType: string | null; change: Change };
export type Action = { label: string; isDangerous: boolean; change: Change; question: Question | null };

export function actionsFor(me: Person, person: Person): Action[] {
  if (!mayManage(me, person)) {
    return [];
  }
  return [...(mayRunAccess(me) ? superActions(person) : []), blockAction(person), deleteAction(person)];
}

export function actionsForInvite(world: World, invite: Invite): Action[] {
  const state = stateOf(world, invite);
  if (state === "joined") {
    return [];
  }
  const resend = simple(state === "waiting" ? "Resend" : "Invite again", sendInvite(invite.email));
  return state === "waiting" ? [resend, simple("Cancel invite", cancelInvite(invite))] : [resend];
}

function superActions(person: Person): Action[] {
  const isAdmin = person.role === "admin";
  return [
    simple(isAdmin ? "Remove as admin" : "Make admin", setAdmin(person, !isAdmin)),
    simple(
      person.staysIn ? "Sign out in an emergency" : "Keep signed in during an emergency",
      setStaysIn(person, !person.staysIn),
    ),
  ];
}

function blockAction(person: Person): Action {
  if (person.isBlocked) {
    return simple("Unblock", setBlocked(person, false));
  }
  const change = setBlocked(person, true);
  return {
    label: "Block",
    isDangerous: true,
    change,
    question: {
      title: `Block ${person.email}?`,
      body: "They're signed out right away and can't sign in again until you unblock them. Their Fables are kept.",
      button: "Block",
      toType: null,
      change,
    },
  };
}

function deleteAction(person: Person): Action {
  const change = deletePerson(person);
  return {
    label: "Delete account",
    isDangerous: true,
    change,
    question: {
      title: `Delete ${person.email}?`,
      body: `Their account and ${count(person.fables, "Fable")} are deleted right away. This can't be undone.`,
      button: "Delete account",
      toType: person.email,
      change,
    },
  };
}

function simple(label: string, change: Change): Action {
  return { label, isDangerous: false, change, question: null };
}
