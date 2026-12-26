import { setImmediate as pause } from "node:timers/promises";

import { describe, expect, it, vi } from "vitest";

async function loadCopy() {
  vi.resetModules();
  const { waitForTurn } = await import("./picture-line.ts");
  return waitForTurn;
}

describe("waitForTurn", () => {
  it("lets one through at a time, past those that fail or hang up, also with two copies of the module", async () => {
    const [one, other] = [await loadCopy(), await loadCopy()];
    const seen: string[] = [];
    const work = async (name: string) => {
      seen.push(`${name} starts`);
      await pause();
      seen.push(`${name} ends`);
    };
    const failing = async () => {
      await work("broken");
      throw new Error("That picture is broken.");
    };
    const visitor = new AbortController();
    const broken = one({ line: "all" }, failing);
    const left = other({ line: "all", signal: visitor.signal }, async () => work("left"));
    const last = other({ line: "all", signal: new AbortController().signal }, async () => work("last"));
    visitor.abort();

    await expect(left).rejects.toThrow("aborted");
    expect(seen).toStrictEqual(["broken starts"]);
    await expect(broken).rejects.toThrow("broken");

    await last;

    expect(seen).toStrictEqual(["broken starts", "broken ends", "last starts", "last ends"]);
  });
});
