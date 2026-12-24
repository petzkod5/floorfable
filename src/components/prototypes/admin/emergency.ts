import type { Question } from "./actions.ts";
import { turnSignInOff } from "./changes.ts";
import { staysThrough } from "./rules.ts";
import { count } from "./words.ts";
import type { World } from "./world.ts";

export function askToTurnSignInOff({ people }: World): Question {
  const leaving = people.filter((person) => person.isSignedIn && !staysThrough(person)).length;
  const staying = people.filter((person) => staysThrough(person) && !person.isBlocked).map(({ email }) => email);
  return {
    title: "Turn sign-in off?",
    body: `This signs out ${leaving === 1 ? "1 person" : `${leaving} people`} right away, and nobody new can join. Admins can sign back in. Everyone else has to wait until you turn it back on. Not signed out: ${staying.join(", ")}.`,
    button: "Turn sign-in off",
    toType: null,
    change: turnSignInOff(),
  };
}

export function countStaying({ people }: World): string {
  const amount = people.filter((person) => !person.isBlocked && (person.role === "admin" || staysThrough(person))).length;
  return amount === 1 ? "1 person can" : `${amount} people can`;
}

export function countWaiting(amount: number): string {
  return `${count(amount, "invite")} waiting`;
}
