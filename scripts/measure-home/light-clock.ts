import { z } from "zod";

import type { OpenHome } from "./visit-home.ts";

const clockSchema = z.object({ asked: z.array(z.number()), lit: z.array(z.number()), putDown: z.number().nullable() });

export type LightClock = z.infer<typeof clockSchema>;

export const WATCH_LIGHT = `(() => {
  globalThis.lightClock = { asked: [], lit: [], putDown: null };
  const Original = Worker;
  globalThis.Worker = class extends Original {
    constructor(...given) {
      super(...given);
      this.addEventListener("message", ({ data }) => {
        if (data?.kind === "light" && data.home) { lightClock.lit.push(performance.now()); }
      });
    }
    postMessage(order, ...rest) {
      if (order?.kind === "home" && order.part === 0) { lightClock.asked.push(performance.now()); }
      super.postMessage(order, ...rest);
    }
  };
  addEventListener("keydown", ({ key }) => {
    if (key === "Enter") { lightClock.putDown = performance.now(); }
  }, true);
})()`;

export async function readLightClock({ devTools, session }: OpenHome): Promise<LightClock> {
  return clockSchema.parse(await devTools.evaluate("lightClock", session));
}
