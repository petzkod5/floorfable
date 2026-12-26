import { answerSignIn, staysSignedIn } from "../../lib/access-rules.ts";
import type { Answer, Role, SignInRefusal, SignInSetting } from "../../lib/access-rules.ts";
import type { ListedPerson } from "../../lib/people.ts";
import { describeAgo } from "./describe-invite.ts";

const EMERGENCY: SignInSetting = { isSignInOn: false };
const SEEN_IS_SAVED_EVERY_MS = 60 * 60_000;

export const ROLE_NAMES: Record<Role, string> = { super: "Super admin", admin: "Admin", user: "User" };

const ACCESS: Record<Answer<SignInRefusal>, string> = {
  yes: "Can sign in",
  UNCONFIRMED: "Hasn't confirmed the address",
  BLOCKED: "Blocked",
  PAUSED: "Can't sign in right now",
};

const SERVICES = new Map([
  ["credential", "Password"],
  ["apple", "Apple"],
  ["github", "GitHub"],
  ["google", "Google"],
  ["pocket-id", "Pocket ID"],
]);

export function describeStatus({ isBlocked, lastSeenAt }: ListedPerson, now: number): string {
  if (isBlocked) {
    return "Blocked";
  }
  return lastSeenAt === null ? "Not seen yet" : `Seen ${describeSeen(lastSeenAt, now).toLowerCase()}`;
}

export function describeAccess(person: ListedPerson, setting: SignInSetting): string {
  return ACCESS[answerSignIn(setting, { ...person, isConfirmed: true })];
}

export function describeEmergency(person: ListedPerson): string {
  const standing = { ...person, isConfirmed: true };
  if (staysSignedIn(EMERGENCY, standing)) {
    return "Stays signed in";
  }
  return answerSignIn(EMERGENCY, standing) === "yes" ? "Signed out, can sign in again" : "Can't sign in";
}

export function describeSeen(lastSeenAt: number | null, now: number): string {
  if (lastSeenAt === null) {
    return "Not yet";
  }
  return now - lastSeenAt < SEEN_IS_SAVED_EVERY_MS ? "In the last hour" : describeAgo(lastSeenAt, now);
}

export function describeInviter({ invitedBy, invitedAs }: ListedPerson): string {
  if (invitedBy === null) {
    return "Nobody";
  }
  return invitedAs === null ? invitedBy : `${invitedBy}, as ${invitedAs}`;
}

export function describeWaysIn(services: string[]): string {
  return services.map((service) => SERVICES.get(service) ?? service).join(", ") || "Nothing yet";
}
