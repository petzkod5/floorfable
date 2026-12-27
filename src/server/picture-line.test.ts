import { setImmediate as pause } from "node:timers/promises";

import { describe, expect, it } from "vitest";

import { waitForTurn } from "./picture-line.ts";

describe("waitForTurn", () => {
  it("lets one through at a time, past those that fail or hang up", async () => {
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
    const broken = waitForTurn({ line: "all" }, failing);
    const left = waitForTurn({ line: "all", signal: visitor.signal }, async () => work("left"));
    const last = waitForTurn({ line: "all", signal: new AbortController().signal }, async () => work("last"));
    visitor.abort();

    await expect(left).rejects.toThrow("aborted");
    expect(seen).toStrictEqual(["broken starts"]);
    await expect(broken).rejects.toThrow("broken");

    await last;

    expect(seen).toStrictEqual(["broken starts", "broken ends", "last starts", "last ends"]);
  });
});
