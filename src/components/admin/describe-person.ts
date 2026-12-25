import type { Role } from "../../lib/access-rules.ts";
import type { ListedPerson } from "../../lib/people.ts";
import { describeAgo } from "./describe-invite.ts";

const SEEN_IS_SAVED_EVERY_MS = 60 * 60_000;

export const ROLE_NAMES: Record<Role, string> = { super: "Super admin", admin: "Admin", user: "User" };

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

export function describeSeen(lastSeenAt: number | null, now: number): string {
  if (lastSeenAt === null) {
    return "Not yet";
  }
  return now - lastSeenAt < SEEN_IS_SAVED_EVERY_MS ? "In the last hour" : describeAgo(lastSeenAt, now);
}

export function describeWaysIn(services: string[]): string {
  return services.map((service) => SERVICES.get(service) ?? service).join(", ") || "Nothing yet";
}
