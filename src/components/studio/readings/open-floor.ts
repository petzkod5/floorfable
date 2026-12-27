import type { TakenFloor } from "../../../lib/fable.ts";
import { buildPlan, UnusablePlanError } from "../../../lib/plan/build.ts";
import type { ReadingProblem } from "../../../lib/readings.ts";
import type { HomeFloor } from "../home.ts";
import { WORDS } from "./reading-error.ts";
import { requestPlan } from "./readings-api.ts";
import type { Asker } from "./readings-api.ts";

type Label = Pick<HomeFloor, "name" | "storey">;

export async function openFloor({ name, storey }: Label, task: TakenFloor, asker: Asker): Promise<HomeFloor> {
  const { plan: raw, picture } = await requestPlan(task.reading, task.position, asker);
  const { id, width, height } = picture;
  return { name, storey, picture: { id }, width, height, raw, plan: buildPlan(raw), arrangement: null, task };
}

export async function explainProblem(problem: ReadingProblem, task: TakenFloor, asker: Asker): Promise<string> {
  if (problem === "unusable-plan") {
    const { plan } = await requestPlan(task.reading, task.position, asker);
    return explainUnusable(() => buildPlan(plan)) ?? WORDS[problem];
  }
  return WORDS[problem];
}

function explainUnusable(build: () => object): string | null {
  try {
    build();
    return null;
  } catch (error) {
    if (error instanceof UnusablePlanError) {
      return error.message;
    }
    throw error;
  }
}
