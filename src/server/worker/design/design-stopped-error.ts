import type { DesignProblem } from "../../../lib/design/design.ts";

const ENDS_EVERYTHING = new Set<DesignProblem>(["signed-out", "interrupted", "fable-gone"]);

export class DesignStoppedError extends Error {
  override name = "DesignStoppedError";
  readonly problem: DesignProblem;

  constructor(problem: DesignProblem, options?: ErrorOptions) {
    super(problem, options);
    this.problem = problem;
  }

  get endsEverything(): boolean {
    return ENDS_EVERYTHING.has(this.problem);
  }
}
