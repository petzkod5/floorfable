import { setTimeout as pause } from "node:timers/promises";

import { z } from "zod";

import type { Download } from "./downloads.ts";
import { forgetFrames, readFrameGaps } from "./frame-counter.ts";
import { holdKey } from "./keys.ts";
import type { Key } from "./keys.ts";
import { visitHome } from "./visit-home.ts";
import type { OpenHome, Visit } from "./visit-home.ts";

export type Watching = { hold: Key; measureMs: number };
export type Seen = { gaps: number[]; downloads: Download[]; graphics: string };

const TO_GET_GOING_MS = 1500;
const FIND_GRAPHICS = `navigator.gpu.requestAdapter({ powerPreference: "high-performance" })
  .then(({ info }) => [info.vendor, info.architecture, navigator.userAgent.match(/Chrome\\/\\S+/)[0]].join(" "))`;

export async function watchHome(visit: Visit, watching: Watching): Promise<Seen> {
  return visitHome(visit, async (home) => {
    const { devTools, session, downloads } = home;
    const gaps = await measure(home, watching);
    return {
      gaps,
      downloads: downloads.largestFirst(),
      graphics: z.string().parse(await devTools.evaluate(FIND_GRAPHICS, session)),
    };
  });
}

async function measure(home: OpenHome, { hold, measureMs }: Watching): Promise<number[]> {
  const { devTools, session } = home;
  const release = holdKey(home, hold);
  try {
    await pause(TO_GET_GOING_MS);
    await forgetFrames(devTools, session);
    await pause(measureMs);
    return await readFrameGaps(devTools, session);
  } finally {
    await release();
  }
}
