import type { InviteState } from "./rules.ts";
import { stateOf } from "./rules.ts";
import { HOUR } from "./world.ts";
import type { Invite, NewAccounts, Person, Role, World } from "./world.ts";

export const ACCOUNT_CHOICES: Record<NewAccounts, string> = {
  open: "Open",
  invited: "Invite only",
  closed: "Closed",
};
export const ACCOUNT_MEANINGS: Record<NewAccounts, string> = {
  open: "Anyone can create an account.",
  invited: "New people need an invite from an admin.",
  closed: "Nobody new can join, even with an invite.",
};
export const ROLE_NAMES: Record<Role, string> = { super: "Super admin", admin: "Admin", member: "User" };
export const NEW_ACCOUNT_KEYS = ["open", "invited", "closed"] as const;

const DAY = 24 * HOUR;
const clock = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  hour: "numeric",
  minute: "2-digit",
  timeZone: "UTC",
});

export function describeTime(at: number): string {
  return clock.format(at);
}

export function describeLength(span: number): string {
  if (span < HOUR) {
    return count(Math.max(1, Math.round(span / HOUR * 60)), "minute");
  }
  return span < 2 * DAY ? count(Math.round(span / HOUR), "hour") : count(Math.round(span / DAY), "day");
}

export function describeAgo({ now }: World, at: number): string {
  return now - at < HOUR / 60 ? "just now" : `${describeLength(now - at)} ago`;
}

export function describeInvite(world: World, invite: Invite): string {
  const words: Record<InviteState, string> = {
    waiting: `Expires in ${describeLength(invite.expiresAt - world.now)}`,
    expired: `Expired ${describeAgo(world, invite.expiresAt)}`,
    joined: "Joined",
    cancelled: "Cancelled",
  };
  return words[stateOf(world, invite)];
}

export function describePerson(world: World, person: Person): string {
  if (person.isBlocked) {
    return "Blocked";
  }
  return person.isSignedIn ? `Seen ${describeAgo(world, person.seenAt)}` : "Signed out";
}

export function count(amount: number, thing: string): string {
  return `${amount} ${thing}${amount === 1 ? "" : "s"}`;
}
