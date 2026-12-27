import { repeat } from "../worker/repeat.ts";
import { rest } from "../worker/rest.ts";
import { cleanUp } from "./clean-up.ts";

const NEXT_LOOK_MS = 60_000;

export async function keepCleaning(stop: AbortSignal): Promise<void> {
  await repeat(
    async () => cleanUp(stop),
    async () => rest(NEXT_LOOK_MS, stop),
    stop,
  );
}
