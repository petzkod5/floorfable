import type { OpeningKind, RawPlan } from "../../../lib/plan/schema.ts";

export function describeFound({ openings }: Pick<RawPlan, "openings">, opening: string): string {
  const count = (kind: OpeningKind): number => openings.filter((one) => one.kind === kind).length;
  const doors = countWords(count("door"), "door");
  const windows = countWords(count("window"), "window");
  const passages = count("passage");
  return passages === 0
    ? `${opening} ${doors} and ${windows}.`
    : `${opening} ${doors}, ${countWords(passages, "passage")} and ${windows}.`;
}

function countWords(count: number, thing: string): string {
  return `${count === 0 ? "no" : count} ${thing}${count === 1 ? "" : "s"}`;
}
