import type { Feature, Spending, UsageCosts } from "../../../lib/usage.ts";
import { describeCost, formatDollars, ONE_CENT } from "../describe-cost.ts";
import { describeNumber } from "../describe-number.ts";

const FEATURE_NAMES: Record<Feature, string> = {
  "plan-search": "Finding the floors in a file",
  "plan-reading": "Reading a floor",
  "second-look": "Second look at a floor",
  "read-again": "Reading a plan again",
  design: "Designing furniture",
  assistant: "Answering messages to the assistant",
};

export function nameFeature(feature: Feature | null): string {
  return feature === null ? "Not noted" : FEATURE_NAMES[feature];
}

export function describeSpending(spending: Spending): string {
  const isKnownToBeFree = spending.calls > 0 && spending.dollars === 0 && !hasUnknownPrice(spending);
  return isKnownToBeFree ? "Nothing charged" : describeCost(spending);
}

export function describeCalls({ calls, failed, cancelled, underWay }: Spending): string {
  const apart = [
    failed > 0 ? `${describeNumber(failed)} failed` : "",
    cancelled > 0 ? `${describeNumber(cancelled)} cancelled` : "",
    underWay > 0 ? `${describeNumber(underWay)} under way` : "",
  ].filter((words) => words !== "");
  return apart.length === 0 ? describeNumber(calls) : `${describeNumber(calls)} (${apart.join(", ")})`;
}

export function describeHomeCost({ forPlans, homesRead }: UsageCosts): string {
  if (homesRead === 0) {
    return "not known, because no home was recorded in this period";
  }
  const known = forPlans.dollars / homesRead;
  if (!hasUnknownPrice(forPlans)) {
    return formatDollars(known);
  }
  return known === 0 ? "not known yet" : `at least ${known < ONE_CENT ? "a fraction of a cent" : formatDollars(known)}`;
}

export function hasUnknownPrice({ withoutPrice, underWay }: Spending): boolean {
  return withoutPrice > 0 || underWay > 0;
}
