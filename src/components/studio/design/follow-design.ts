import type { Design, DesignState, NewDesign } from "../../../lib/design/design.ts";
import { AppError } from "../../app-error.ts";
import { patiently, throwUnlessItPasses, throwUnlessSignedOut, willPass } from "../readings/follow-reading.ts";
import type { Reader } from "../readings/follow-reading.ts";
import { untilNextLook } from "../readings/next-look.ts";
import { describeProblem, describeProgress } from "./describe-design.ts";
import { leaveDesign, requestDesign, startDesign } from "./designs-api.ts";

const OFTEN_FOR_MS = 60_000;
const OFTEN_MS = 2000;
const SELDOM_MS = 5000;
const LEAVE_TRIES = 3;

export async function followDesign(design: NewDesign, follower: Reader): Promise<Design> {
  const { id } = design;
  const { ownerId, signal } = follower;
  signal.throwIfAborted();
  const leave = (): void => {
    void leaveForSure(id, ownerId);
  };
  signal.addEventListener("abort", leave, { once: true });
  try {
    await patiently(async () => startDesign(design, follower), follower, throwUnlessItPasses);
    return await untilDone(id, follower);
  } finally {
    signal.removeEventListener("abort", leave);
  }
}

export async function leaveForSure(id: string, ownerId: string, triesLeft = LEAVE_TRIES): Promise<void> {
  try {
    await leaveDesign(id, { ownerId });
  } catch (error) {
    if (triesLeft > 1 && willPass(error)) {
      await untilNextLook(OFTEN_MS);
      await leaveForSure(id, ownerId, triesLeft - 1);
    }
  }
}

async function untilDone(id: string, follower: Reader): Promise<Design> {
  for await (const { state, problem, design } of statesOf(id, follower)) {
    if (state === "done" && design) {
      return design;
    }
    if (problem) {
      throw new AppError(describeProblem(problem));
    }
  }
  throw new AppError(describeProblem("interrupted"));
}

async function* statesOf(id: string, follower: Reader): AsyncGenerator<DesignState> {
  const startedAt = performance.now();
  while (!follower.signal.aborted) {
    yield nextState(id, follower, performance.now() - startedAt < OFTEN_FOR_MS ? OFTEN_MS : SELDOM_MS);
  }
}

async function nextState(id: string, follower: Reader, wait: number): Promise<DesignState> {
  await untilNextLook(wait, follower.signal);
  const state = await patiently(async () => requestDesign(id, follower), follower, throwUnlessSignedOut);
  follower.tell(describeProgress(state));
  return state;
}
