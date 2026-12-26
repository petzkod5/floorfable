import type { Question } from "./saving/use-saving.ts";

export const ONE_AT_A_TIME = "Plans are read one at a time. Drop a single file.";

export function describeWaiting(question: Question | null): string {
  return question ? "Choose first whether to stay here or leave." : "Wait until this is done, or cancel it first.";
}
