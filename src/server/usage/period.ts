import { sql } from "kysely";
import type { RawBuilder } from "kysely";

import type { Span, UsagePeriod } from "../../lib/usage.ts";
import { startOfMonth } from "../reading-costs.ts";
import type { History } from "./history.ts";

type Limits = { from: Date; to: Date };
export type Period = Limits & { completeFrom: Date; spans: Span[] };

const DAY = 24 * 60 * 60_000;
const WEEK = 7 * DAY;
const MONTHS_IN_A_YEAR = 12;
const SUNDAY_TO_MONDAY = 6;

const LIMITS: Record<UsagePeriod, (now: Date, began: Date) => Limits> = {
  "4-weeks": (now) => lastWeeks(4, now),
  "12-weeks": (now) => lastWeeks(12, now),
  "52-weeks": (now) => lastWeeks(52, now),
  "this-month": (now) => ({ from: startOfMonth(now), to: startOfMonth(now, 1) }),
  "last-month": (now) => ({ from: startOfMonth(now, -1), to: startOfMonth(now) }),
  all: (now, began) => ({ from: startOfMonth(began < now ? began : now), to: startOfMonth(now, 1) }),
};

export function findPeriod(choice: UsagePeriod, now: Date, { began, completeSince }: History): Period {
  const limits = LIMITS[choice](now, began ?? now);
  const { from, to } = limits;
  const completeFrom = new Date(Math.max(from.getTime(), (completeSince ?? to).getTime()));
  return { from, to, completeFrom, spans: choice === "all" ? splitIntoMonths(limits) : splitIntoWeeks(limits) };
}

export function isWithin(at: RawBuilder<Date>, { from, to }: Period): RawBuilder<boolean> {
  return sql<boolean>`(${at} >= ${from} AND ${at} < ${to})`;
}

export function spanOf(at: RawBuilder<Date>, { spans }: Period): RawBuilder<number> {
  const beginnings = spans.map(({ from }) => new Date(from));
  return sql<number>`(width_bucket(${at}, ${beginnings}::timestamptz[]) - 1)`;
}

function splitIntoWeeks({ from, to }: Limits): Span[] {
  const firstMonday = startOfWeek(from).getTime();
  const amount = Math.ceil((to.getTime() - firstMonday) / WEEK);
  return Array.from({ length: amount }, (_, index) => {
    const monday = firstMonday + index * WEEK;
    return { from: Math.max(monday, from.getTime()), to: Math.min(monday + WEEK, to.getTime()) };
  });
}

function splitIntoMonths({ from, to }: Limits): Span[] {
  const years = to.getUTCFullYear() - from.getUTCFullYear();
  const amount = years * MONTHS_IN_A_YEAR + to.getUTCMonth() - from.getUTCMonth();
  return Array.from({ length: amount }, (_, index) => ({
    from: startOfMonth(from, index).getTime(),
    to: startOfMonth(from, index + 1).getTime(),
  }));
}

function lastWeeks(amount: number, now: Date): Limits {
  const to = startOfWeek(now).getTime() + WEEK;
  return { from: new Date(to - amount * WEEK), to: new Date(to) };
}

function startOfWeek(at: Date): Date {
  const daysSinceMonday = (at.getUTCDay() + SUNDAY_TO_MONDAY) % 7;
  return new Date(Date.UTC(at.getUTCFullYear(), at.getUTCMonth(), at.getUTCDate() - daysSinceMonday));
}
