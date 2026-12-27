import { sql } from "kysely";
import type { RawBuilder } from "kysely";

import type { UsagePeriod, Span } from "../../lib/usage.ts";
import { startOfMonth } from "../reading-costs.ts";

type Limits = { from: Date; to: Date };
export type Period = Limits & { recordedFrom: Date; firstMonday: Date; spans: Span[] };

const DAY = 24 * 60 * 60_000;
const WEEK = 7 * DAY;
const SECONDS_IN_A_WEEK = WEEK / 1000;
const SUNDAY_TO_MONDAY = 6;

const LIMITS: Record<UsagePeriod, (now: Date) => Limits> = {
  "4-weeks": (now) => lastWeeks(4, now),
  "12-weeks": (now) => lastWeeks(12, now),
  "52-weeks": (now) => lastWeeks(52, now),
  "this-month": (now) => ({ from: startOfMonth(now), to: startOfMonth(now, 1) }),
  "last-month": (now) => ({ from: startOfMonth(now, -1), to: startOfMonth(now) }),
};

export function findPeriod(choice: UsagePeriod, now: Date, firstEvent: Date | null): Period {
  const { from, to } = LIMITS[choice](now);
  const recordedFrom = new Date(Math.max(from.getTime(), (firstEvent ?? to).getTime()));
  const firstMonday = startOfWeek(from);
  const amount = Math.ceil((to.getTime() - firstMonday.getTime()) / WEEK);
  const spans = Array.from({ length: amount }, (_, index) => {
    const monday = firstMonday.getTime() + index * WEEK;
    return { from: Math.max(monday, from.getTime()), to: Math.min(monday + WEEK, to.getTime()) };
  });
  return { from, to, recordedFrom, firstMonday, spans };
}

export function isWithin(at: RawBuilder<Date>, { from, to }: Period): RawBuilder<boolean> {
  return sql<boolean>`(${at} >= ${from} AND ${at} < ${to})`;
}

export function spanOf(at: RawBuilder<Date>, { firstMonday }: Period): RawBuilder<number> {
  return sql<number>`div(extract(epoch FROM ${at} - ${firstMonday}::timestamptz), ${SECONDS_IN_A_WEEK})::integer`;
}

function lastWeeks(amount: number, now: Date): Limits {
  const to = startOfWeek(now).getTime() + WEEK;
  return { from: new Date(to - amount * WEEK), to: new Date(to) };
}

function startOfWeek(at: Date): Date {
  const daysSinceMonday = (at.getUTCDay() + SUNDAY_TO_MONDAY) % 7;
  return new Date(Date.UTC(at.getUTCFullYear(), at.getUTCMonth(), at.getUTCDate() - daysSinceMonday));
}
