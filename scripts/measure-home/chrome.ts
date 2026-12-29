import { spawn } from "node:child_process";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { createInterface } from "node:readline";

import { untilOver } from "../dev/child.ts";
import { DevTools } from "./devtools.ts";

export type View = { width: number; height: number };
type Chrome = { devTools: DevTools; close: () => Promise<void> };

const ADDRESS = /^DevTools listening on (?<address>ws:\S+)$/u;
const AS_FAST_AS_POSSIBLE = ["--disable-gpu-vsync", "--disable-frame-rate-limit"];
const NEVER_RESTING = [
  "--disable-backgrounding-occluded-windows",
  "--disable-renderer-backgrounding",
  "--disable-background-timer-throttling",
];

export async function openChrome(program: string, { width, height }: View): Promise<Chrome> {
  const profile = await mkdtemp(path.join(tmpdir(), "measure-home-"));
  const chrome = spawn(
    program,
    [
      "--headless=new",
      "--remote-debugging-port=0",
      `--user-data-dir=${profile}`,
      `--window-size=${width},${height}`,
      "--force-device-scale-factor=1",
      "--no-first-run",
      ...AS_FAST_AS_POSSIBLE,
      ...NEVER_RESTING,
      "about:blank",
    ],
    { stdio: ["ignore", "ignore", "pipe"] },
  );
  const devTools = await DevTools.open(await findAddress(createInterface({ input: chrome.stderr })));
  return {
    devTools,
    close: async () => {
      try {
        await devTools.ask("Browser.close");
      } catch {
        chrome.kill();
      }
      await untilOver(chrome);
      await rm(profile, { recursive: true, force: true, maxRetries: 10, retryDelay: 300 });
    },
  };
}

async function findAddress(lines: AsyncIterable<string>): Promise<string> {
  for await (const line of lines) {
    const address = ADDRESS.exec(line)?.groups?.["address"];
    if (address !== undefined) {
      return address;
    }
  }
  throw new Error("Chrome closed before it could be reached.");
}
