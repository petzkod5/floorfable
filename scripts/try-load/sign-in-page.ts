import { once } from "node:events";
import { get, IncomingMessage } from "node:http";
import { buffer } from "node:stream/consumers";
import { setInterval as every } from "node:timers/promises";

import { requireSetting } from "../../src/server/env.ts";

const EVERY_MS = 500;
const OK = 200;

export async function watchSignInPage(stop: AbortSignal): Promise<number[]> {
  const times = [openLikeNewVisitor()];
  for await (const _ of every(EVERY_MS)) {
    if (stop.aborted) {
      break;
    }
    times.push(openLikeNewVisitor());
  }
  return Promise.all(times);
}

async function openLikeNewVisitor(): Promise<number> {
  const startedAt = performance.now();
  try {
    const request = get(new URL("/login", requireSetting("BETTER_AUTH_URL")), { agent: false });
    const answers: unknown[] = await once(request, "response");
    const [page] = answers;
    if (!(page instanceof IncomingMessage) || page.statusCode !== OK) {
      throw new Error("It isn't the page.");
    }
    await buffer(page);
    return performance.now() - startedAt;
  } catch (error) {
    console.info(`The sign-in page didn't open: ${String(error)}`);
    return Infinity;
  }
}
