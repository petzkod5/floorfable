import type { DesignProblem, DesignState, DesignStep, Missing } from "../../../lib/design/design.ts";

const LATER = "Designs can't be made right now. Your home and your answers are safe. Try again later.";
const AGAIN = "Something went wrong while the design was made. Your home hasn't changed. Try again.";

const PROBLEMS: Record<DesignProblem, string> = {
  busy: "Claude has too much to do right now. Try again in a few minutes.",
  unreachable: "Claude can't be reached right now. Try again in a few minutes.",
  "spend-limit": LATER,
  misconfigured: LATER,
  declined: "Claude didn't want to make this design. Change what you wrote in your answers and try again.",
  "too-detailed": "This home is too large for one design. Choose one room instead.",
  "bad-answer": AGAIN,
  "signed-out": "Your session ended before the design was done. Sign in again and start a new one.",
  interrupted: AGAIN,
  "catalog-down": "The furniture stores can't be reached right now. Try again in a few minutes.",
  "budget-too-small": "Nothing fits this budget. Raise it, or choose one room instead of the whole home.",
  "nothing-suitable":
    "The stores have nothing in stock that suits these rooms and this budget. Try another room or currency, or change your answers.",
  "nothing-fits": "No furniture could be placed with enough space around it. Try another room, or start over.",
  "price-limit": "This design would cost more to make than is allowed here. Choose one room instead.",
  "fable-gone": "This Fable was deleted, so its design wasn't made.",
};

const STEPS: Record<DesignStep, string> = {
  planning: "Planning what each room needs",
  searching: "Looking through the stores",
  arranging: "Choosing and placing the furniture",
  correcting: "Moving what didn't fit",
};

const REASONS: Record<Missing["why"], string> = {
  "too-expensive": "too expensive for this budget",
  "not-found": "nothing suitable in stock",
  "no-room": "no free place that keeps doors, windows and paths clear",
  "over-budget": "didn't fit the budget any more",
  "left-out": "left out by the designer",
};

export function describeProblem(problem: DesignProblem): string {
  return PROBLEMS[problem];
}

export function describeProgress({ state, step, isPaused }: DesignState): string {
  if (state === "waiting" || step === null) {
    return isPaused ? "Designs are paused right now. Yours will go on by itself." : "Waiting for its turn";
  }
  return STEPS[step];
}

export function describeMissing({ room, what, why }: Missing): string {
  return `${room}: ${what}, ${REASONS[why]}`;
}
