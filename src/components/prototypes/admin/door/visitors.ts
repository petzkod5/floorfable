import { answerJoin, answerSignIn, stateOf } from "../rules.ts";
import type { Answer } from "../rules.ts";
import { ROLE_NAMES } from "../words.ts";
import type { Invite, Person, World } from "../world.ts";

export type Visitor = { id: string; label: string; email: string; person: Person | null; invite: Invite | null };

const STRANGER: Visitor = {
  id: "stranger",
  label: "Someone without an invite",
  email: "stranger@example.com",
  person: null,
  invite: null,
};

export function findVisitors(world: World): Visitor[] {
  const invited = world.invites.map((invite) => ({
    id: `invite-${invite.id}`,
    label: `${invite.email}, opening their invite (${stateOf(world, invite)})`,
    email: invite.email,
    person: null,
    invite,
  }));
  const known = world.people.map((person) => ({
    id: person.id,
    label: `${person.email}, ${describeStanding(person)}`,
    email: person.email,
    person,
    invite: null,
  }));
  return [STRANGER, ...invited, ...known];
}

export function answerVisitor(world: World, { person, invite }: Visitor): Answer {
  return person ? answerSignIn(world, person) : answerJoin(world, invite);
}

function describeStanding({ role, isBlocked, staysIn }: Person): string {
  if (isBlocked) {
    return "blocked";
  }
  return staysIn ? "emergency exception" : ROLE_NAMES[role].toLowerCase();
}
