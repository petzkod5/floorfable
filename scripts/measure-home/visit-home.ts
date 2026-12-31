import { writeFile } from "node:fs/promises";
import { setTimeout as pause } from "node:timers/promises";

import { z } from "zod";

import { addressOfFable } from "../../src/lib/studio-address.ts";
import { openChrome } from "./chrome.ts";
import type { View } from "./chrome.ts";
import type { DevTools } from "./devtools.ts";
import { Downloads } from "./downloads.ts";
import { COUNT_FRAMES } from "./frame-counter.ts";
import { WATCH_LIGHT } from "./light-clock.ts";

export type Visit = {
  program: string;
  window: View;
  site: string;
  cookie: string;
  homeId: string;
  quality: string;
  view: object;
  settleMs: number;
  blocked: string[];
  picture: string | null;
};
export type OpenHome = { devTools: DevTools; session: string; downloads: Downloads };

const attachedSchema = z.object({ sessionId: z.string() });
const targetSchema = z.object({ targetId: z.string() });
const pictureSchema = z.object({ data: z.base64() });

export async function visitHome<Seen>(visit: Visit, look: (home: OpenHome) => Promise<Seen>): Promise<Seen> {
  const { devTools, close } = await openChrome(visit.program, visit.window);
  try {
    const downloads = new Downloads(devTools);
    const session = await openPage(devTools);
    await prepare(devTools, session, visit);
    const address = new URL(addressOfFable(visit.homeId), visit.site).href;
    await devTools.ask("Page.navigate", { url: address }, session);
    await pause(visit.settleMs);
    if (visit.picture !== null) {
      await savePicture(devTools, session, visit.picture);
    }
    await requireHome(devTools, session, address);
    return await look({ devTools, session, downloads });
  } finally {
    await close();
  }
}

async function requireHome(devTools: DevTools, session: string, address: string): Promise<void> {
  const shown = await devTools.evaluate("location.href", session);
  if (shown !== address) {
    throw new Error(`The home didn't open: ${address} led to ${String(shown)}.`);
  }
  if ((await devTools.evaluate("'graphicsQueue' in globalThis", session)) !== true) {
    throw new Error("The home wasn't drawn yet. Give it longer with --settle.");
  }
}

async function openPage(devTools: DevTools): Promise<string> {
  const { targetId } = targetSchema.parse(await devTools.ask("Target.createTarget", { url: "about:blank" }));
  const attached = await devTools.ask("Target.attachToTarget", { targetId, flatten: true });
  const { sessionId } = attachedSchema.parse(attached);
  devTools.on("Target.attachedToTarget", (params) => {
    void devTools.failNextAskIfFails(includeWorker(devTools, attachedSchema.parse(params).sessionId));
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
  const { window, site, cookie, homeId, quality, view, blocked } = visit;
  const cookies = cookie.split("; ").map((pair) => {
    const [name = "", ...value] = pair.split("=");
    return { name, value: value.join("="), url: site };
  });
  const lastView = JSON.stringify({ ...view, keptAt: 1 });
  const choices = [
    `localStorage.setItem("floorfable.quality", ${JSON.stringify(quality)})`,
    `localStorage.setItem("floorfable.last-view.1.${homeId}", ${JSON.stringify(lastView)})`,
    COUNT_FRAMES,
    WATCH_LIGHT,
  ];
  const source = `if (location.protocol.startsWith("http")) { ${choices.join(";\n")} }`;
  await devTools.ask("Emulation.setDeviceMetricsOverride", { ...window, deviceScaleFactor: 1, mobile: false }, session);
  await devTools.ask("Network.setCookies", { cookies }, session);
  await devTools.ask("Network.setBlockedURLs", { urls: blocked }, session);
  await devTools.ask("Page.enable", {}, session);
  await devTools.ask("Page.addScriptToEvaluateOnNewDocument", { source }, session);
}

export async function savePicture(devTools: DevTools, session: string, file: string): Promise<void> {
  const { data } = pictureSchema.parse(await devTools.ask("Page.captureScreenshot", { format: "png" }, session));
  await writeFile(file, Buffer.from(data, "base64"));
}
