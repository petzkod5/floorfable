import { stateOfInvite } from "../../lib/access-rules.ts";
import type { InviteState } from "../../lib/access-rules.ts";
import type { Invite } from "../../lib/invites.ts";
import { describeNumber } from "./describe-number.ts";

export const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

export function asOf(now: number, invites: Invite[]): Invite[] {
  return invites.map((invite) =>
    invite.state === "waiting"
      ? { ...invite, state: stateOfInvite({ expiresAt: invite.expiresAt, outcome: null }, now) }
      : invite,
  );
}

export function describeState({ state, expiresAt, hasFailedEmail, usedBy }: Invite, now: number): string {
  const words: Record<InviteState, string> = {
    waiting: `Waiting, ${describeLength(expiresAt - now)} left`,
    expired: `Expired ${describeAgo(expiresAt, now)}`,
    used: usedBy === null ? "Used" : `Used by ${usedBy}`,
    replaced: "Replaced",
    cancelled: "Cancelled",
  };
  const isUnsent = hasFailedEmail && (state === "waiting" || state === "expired");
  return isUnsent ? `${words[state]}. Email not sent` : words[state];
}

export function describeAgo(at: number, now: number): string {
  return now - at < MINUTE ? "just now" : `${describeLength(now - at)} ago`;
}

function describeLength(length: number): string {
  if (length < HOUR) {
    return count(Math.max(1, Math.round(length / MINUTE)), "minute");
  }
  return length < 2 * DAY ? count(Math.round(length / HOUR), "hour") : count(Math.round(length / DAY), "day");
}

export function count(amount: number, thing: string): string {
  return `${describeNumber(amount)} ${thing}${amount === 1 ? "" : "s"}`;
}
