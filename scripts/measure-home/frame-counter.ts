import { z } from "zod";

import type { DevTools } from "./devtools.ts";

const gapsSchema = z.array(z.number()).min(2, "The home wasn't drawn while it was measured.");

export const COUNT_FRAMES = `(() => {
  let isNew = true;
  const newTick = () => { isNew = true; requestAnimationFrame(newTick); };
  requestAnimationFrame(newTick);
  globalThis.drawnFrames = [];
  const original = GPUCanvasContext.prototype.getCurrentTexture;
  GPUCanvasContext.prototype.getCurrentTexture = function () {
    if (isNew) { drawnFrames.push(performance.now()); isNew = false; }
    globalThis.graphicsQueue = this.getConfiguration().device.queue;
    return original.call(this);
  };
})()`;

const READ_ONCE_FINISHED = `(async () => {
  const times = [...drawnFrames];
  await graphicsQueue.onSubmittedWorkDone();
  times.push(performance.now());
  return times.slice(1).map((time, index) => time - times[index]);
})()`;

export async function forgetFrames(devTools: DevTools, session: string): Promise<void> {
  await devTools.evaluate("void (drawnFrames.length = 0)", session);
}

export async function readFrameGaps(devTools: DevTools, session: string): Promise<number[]> {
  return gapsSchema.parse(await devTools.evaluate(READ_ONCE_FINISHED, session));
}
