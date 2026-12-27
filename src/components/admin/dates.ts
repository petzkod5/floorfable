import type { Week } from "../../lib/usage.ts";

const dayFormat = new Intl.DateTimeFormat(undefined, { dateStyle: "medium" });
const momentFormat = new Intl.DateTimeFormat(undefined, { dateStyle: "medium", timeStyle: "short" });

const weekFormat = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", timeZone: "UTC" });
const dateFormat = new Intl.DateTimeFormat("en-US", { dateStyle: "medium", timeZone: "UTC" });

export function describeDay(at: number): string {
  return dayFormat.format(at);
}

export function describeWeek({ from, to }: Week): string {
  return weekFormat.formatRange(from, to - 1);
}

export function describePeriod(from: number, to: number): string {
  return `${dateFormat.formatRange(from, to - 1)}, in UTC`;
}

export function describeDate(at: number): string {
  return dateFormat.format(at);
}

export function describeMoment(at: number): string {
  return momentFormat.format(at);
}
