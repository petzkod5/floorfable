import type { FableSummary } from "../../lib/fable.ts";
import { hasCrashed } from "../crash/crashed-fables.ts";
import { lastSeenAt } from "./last-views.ts";

export function lastUsedFirst(fables: FableSummary[]): FableSummary[] {
  return fables.filter(({ id }) => !hasCrashed(id)).toSorted((first, second) => lastUsedAt(second) - lastUsedAt(first));
}

function lastUsedAt({ id, updatedAt }: FableSummary): number {
  return Math.max(updatedAt, lastSeenAt(id));
}
