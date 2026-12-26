import type { OpeningKind, RawPlan } from "../../../lib/plan/schema.ts";

export function describeFound({ openings }: Pick<RawPlan, "openings">): string {
  const count = (kind: OpeningKind): number => openings.filter((opening) => opening.kind === kind).length;
  const doors = countWords(count("door"), "door");
  const windows = countWords(count("window"), "window");
  const passages = count("passage");
  return passages === 0
    ? `Found ${doors} and ${windows}.`
    : `Found ${doors}, ${countWords(passages, "passage")} and ${windows}.`;
}

function countWords(count: number, thing: string): string {
  return `${count === 0 ? "no" : count} ${thing}${count === 1 ? "" : "s"}`;
}
