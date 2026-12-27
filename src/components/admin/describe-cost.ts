import type { CostOfMonth, Costs } from "../../lib/people.ts";
import { count } from "./describe-invite.ts";

export type MonthNames = Record<keyof Costs, string>;

const ONE_CENT = 0.01;

const monthFormat = new Intl.DateTimeFormat("en-US", { month: "long", timeZone: "UTC" });
const dollarFormat = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });

export function nameMonths(thisMonth: number): MonthNames {
  return { thisMonth: monthFormat.format(thisMonth), lastMonth: monthFormat.format(thisMonth - 1) };
}

export function describeCost({ dollars, withoutPrice }: CostOfMonth): string {
  if (withoutPrice === 0) {
    return formatDollars(dollars);
  }
  const unknown = `${count(withoutPrice, "call")} without a price`;
  return dollars === 0 ? unknown : `${formatDollars(dollars)}, ${unknown}`;
}

export function describeDeleted(deleted: CostOfMonth): string {
  const isNothing = deleted.dollars === 0 && deleted.withoutPrice === 0;
  return isNothing ? "" : ` (deleted accounts: ${describeCost(deleted)})`;
}

function formatDollars(dollars: number): string {
  if (dollars === 0) {
    return "$0";
  }
  return dollars < ONE_CENT ? "less than $0.01" : dollarFormat.format(dollars);
}
