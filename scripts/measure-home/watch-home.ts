import { writeFile } from "node:fs/promises";
import { setTimeout as pause } from "node:timers/promises";

import { z } from "zod";

import { openChrome } from "./chrome.ts";
import type { View } from "./chrome.ts";
import type { DevTools } from "./devtools.ts";
import { Downloads } from "./downloads.ts";
import type { Download } from "./downloads.ts";
import { COUNT_FRAMES, forgetFrames, readFrameGaps } from "./frame-counter.ts";

export type Viewpoint = { name: string; view: object; hold: { code: string; key: string } };
export type Visit = {
  program: string;
  window: View;
  address: string;
  cookie: string;
  homeId: string;
  quality: string;
  viewpoint: Viewpoint;
  settleMs: number;
  measureMs: number;
  blocked: string[];
  picture: string | null;
};
export type Seen = { gaps: number[]; downloads: Download[]; graphics: string };

const KEY_REPEAT_MS = 50;
const TO_GET_GOING_MS = 1500;
const attachedSchema = z.object({ sessionId: z.string() });
const targetSchema = z.object({ targetId: z.string() });
const pictureSchema = z.object({ data: z.base64() });
const FIND_GRAPHICS = `navigator.gpu.requestAdapter({ powerPreference: "high-performance" })
  .then(({ info }) => [info.vendor, info.architecture, navigator.userAgent.match(/Chrome\\/\\S+/)[0]].join(" "))`;

export async function watchHome(visit: Visit): Promise<Seen> {
  const { devTools, close } = await openChrome(visit.program, visit.window);
  try {
    const downloads = new Downloads(devTools);
    const session = await openPage(devTools);
    await prepare(devTools, session, visit);
    await devTools.ask("Page.navigate", { url: visit.address }, session);
    await pause(visit.settleMs);
    if (visit.picture !== null) {
      await savePicture(devTools, session, visit.picture);
    }
    const gaps = await measure(devTools, session, visit);
    return {
      gaps,
      downloads: downloads.largestFirst(),
      graphics: z.string().parse(await devTools.evaluate(FIND_GRAPHICS, session)),
    };
  } finally {
    await close();
  }
}

async function openPage(devTools: DevTools): Promise<string> {
  const { targetId } = targetSchema.parse(await devTools.ask("Target.createTarget", { url: "about:blank" }));
  const attached = await devTools.ask("Target.attachToTarget", { targetId, flatten: true });
  const { sessionId } = attachedSchema.parse(attached);
  devTools.on("Target.attachedToTarget", (params) => {
    void includeWorker(devTools, attachedSchema.parse(params).sessionId);
  });
  await devTools.ask("Network.enable", {}, sessionId);
  await followWorkers(devTools, sessionId);
  return sessionId;
}

async function includeWorker(devTools: DevTools, session: string): Promise<void> {
  try {
    await devTools.ask("Network.enable", {}, session);
    await followWorkers(devTools, session);
  } finally {
    await devTools.ask("Runtime.runIfWaitingForDebugger", {}, session);
  }
}

async function followWorkers(devTools: DevTools, session: string): Promise<void> {
  const params = { autoAttach: true, waitForDebuggerOnStart: true, flatten: true };
  await devTools.ask("Target.setAutoAttach", params, session);
}

async function prepare(devTools: DevTools, session: string, visit: Visit): Promise<void> {
  const { window, address, cookie, homeId, quality, viewpoint, blocked } = visit;
  const cookies = cookie.split("; ").map((pair) => {
    const [name = "", ...value] = pair.split("=");
    return { name, value: value.join("="), url: address };
  });
  const lastView = JSON.stringify({ ...viewpoint.view, keptAt: 1 });
  const choices = [
    `localStorage.setItem("floorfable.quality", ${JSON.stringify(quality)})`,
    `localStorage.setItem("floorfable.last-view.1.${homeId}", ${JSON.stringify(lastView)})`,
    COUNT_FRAMES,
  ];
  const source = `if (location.protocol.startsWith("http")) { ${choices.join(";\n")} }`;
  await devTools.ask("Emulation.setDeviceMetricsOverride", { ...window, deviceScaleFactor: 1, mobile: false }, session);
  await devTools.ask("Network.setCookies", { cookies }, session);
  await devTools.ask("Network.setBlockedURLs", { urls: blocked }, session);
  await devTools.ask("Page.enable", {}, session);
  await devTools.ask("Page.addScriptToEvaluateOnNewDocument", { source }, session);
}

async function measure(devTools: DevTools, session: string, { viewpoint, measureMs }: Visit): Promise<number[]> {
  const release = holdKey(devTools, session, viewpoint.hold);
  try {
    await pause(TO_GET_GOING_MS);
    await forgetFrames(devTools, session);
    await pause(measureMs);
    return await readFrameGaps(devTools, session);
  } finally {
    release();
  }
}

function holdKey(devTools: DevTools, session: string, key: Viewpoint["hold"]): () => void {
  const timer = setInterval(() => {
    void devTools.ask("Input.dispatchKeyEvent", { type: "keyDown", ...key }, session);
  }, KEY_REPEAT_MS);
  return () => clearInterval(timer);
}

async function savePicture(devTools: DevTools, session: string, file: string): Promise<void> {
  const { data } = pictureSchema.parse(await devTools.ask("Page.captureScreenshot", { format: "png" }, session));
  await writeFile(file, Buffer.from(data, "base64"));
}
