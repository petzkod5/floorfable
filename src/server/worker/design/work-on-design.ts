import type { DesignOrder } from "../../../lib/design/design.ts";
import { UnusablePlanError } from "../../../lib/plan/build.ts";
import { readDesignLimits } from "../../designs/design-limits.ts";
import { inDollars, inSeconds } from "../../log-words.ts";
import { whileClaimed } from "../claims.ts";
import { keepTrying, TO_SAVE } from "../keep-trying.ts";
import { reportProblem } from "../report-problem.ts";
import { DesignStoppedError } from "./design-stopped-error.ts";
import { endDesign, FABLE_GONE, readOrder } from "./hold-design.ts";
import type { Ending } from "./hold-design.ts";
import { makeDesign } from "./make-design.ts";
import { paidDesigner } from "./paid-designer.ts";
import type { Bill } from "./paid-designer.ts";
import type { TakenDesign } from "./take-design.ts";

export async function workOnDesign(taken: TakenDesign): Promise<void> {
  const startedAt = performance.now();
  const bill: Bill = { calls: 0, dollars: 0, withoutPrice: 0 };
  await whileClaimed({ on: "designs", claim: taken.claim }, async (cancelled) => {
    const order = await readOrder(taken);
    const ending = order ? await design(taken, order, { bill, cancelled }) : FABLE_GONE;
    const outcome = await keepTrying(async () => endDesign(taken, ending), TO_SAVE);
    const took = inSeconds(performance.now() - startedAt);
    console.info(`Design ${taken.id} ${outcome}. Took ${took}, ${describeBill(bill)}`);
  });
}

async function design(
  taken: TakenDesign,
  order: DesignOrder,
  { bill, cancelled }: { bill: Bill; cancelled: AbortSignal },
): Promise<Ending> {
  try {
    const { dollarsPerDesign } = readDesignLimits();
    const made = await makeDesign(order, paidDesigner(taken, bill, dollarsPerDesign, cancelled));
    return { state: "done", design: made.design };
  } catch (error) {
    return { state: "failed", problem: nameProblem(error) };
  }
}

function nameProblem(error: unknown): DesignStoppedError["problem"] {
  if (error instanceof DesignStoppedError) {
    return error.problem;
  }
  if (error instanceof UnusablePlanError) {
    return "nothing-suitable";
  }
  reportProblem("A design failed", error);
  return "interrupted";
}

function describeBill({ calls, dollars, withoutPrice }: Bill): string {
  const known = `${calls} ${calls === 1 ? "call" : "calls"} cost ${inDollars(dollars)}`;
  return withoutPrice === 0 ? known : `${known} and ${withoutPrice} without a known price`;
}
