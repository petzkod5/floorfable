import type { Invite, Person, World } from "./world.ts";

export type Answer =
  | "in"
  | "paused"
  | "blocked"
  | "closed"
  | "invite-only"
  | "invite-expired"
  | "invite-used"
  | "invite-cancelled";
export type InviteState = "waiting" | "expired" | "joined" | "cancelled";

export function answerSignIn(world: World, person: Person): Answer {
  if (person.role === "super") {
    return "in";
  }
  if (person.isBlocked) {
    return "blocked";
  }
  return world.isSignInOn || person.staysIn || person.role === "admin" ? "in" : "paused";
}

export function answerJoin(world: World, invite: Invite | null): Answer {
  if (!world.isSignInOn) {
    return "paused";
  }
  if (world.newAccounts !== "invited") {
    return world.newAccounts === "open" ? "in" : "closed";
  }
  return invite ? answerInvite(stateOf(world, invite)) : "invite-only";
}

export function stateOf({ now }: World, { end, expiresAt }: Invite): InviteState {
  if (end !== null) {
    return end;
  }
  return now < expiresAt ? "waiting" : "expired";
}

export function mayRunAccess(me: Person): boolean {
  return me.role === "super";
}

export function mayManage(me: Person, other: Person): boolean {
  if (other.role === "super") {
    return false;
  }
  return me.role === "super" || (me.role === "admin" && other.role === "member");
}

export function staysThrough({ role, staysIn }: Person): boolean {
  return role === "super" || staysIn;
}

export function refuseInvite(world: World, email: string): string | null {
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/u.test(email)) {
    return "Enter a valid email address.";
  }
  if (world.people.some((person) => person.email === email)) {
    return `${email} already has an account.`;
  }
  return null;
}

function answerInvite(state: InviteState): Answer {
  const answers = {
    waiting: "in",
    expired: "invite-expired",
    joined: "invite-used",
    cancelled: "invite-cancelled",
  } as const;
  return answers[state];
}
