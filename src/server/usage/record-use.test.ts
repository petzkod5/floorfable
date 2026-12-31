import { afterEach, describe, expect, it, vi } from "vitest";

import { finishBackground } from "../background.ts";
import { recordUse } from "./record-use.ts";

const ROOM_IN_LINE = 101;

describe("the log of usage events that weren't saved", () => {
  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it("counts the lost ones once a minute, and gives the reason of every other failure", async () => {
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
    const log = vi.spyOn(console, "error").mockReturnValue();
    const { promise: canFail, reject: failAll } = Promise.withResolvers<never>();
    const event = { userId: "somebody", what: async () => canFail };
    for (let sent = 0; sent < ROOM_IN_LINE; sent += 1) {
      recordUse(event);
    }
    recordUse(event);
    recordUse(event, event);
    const reason = new Error("The reason");
    failAll(reason);
    await finishBackground();

    expect(log).toHaveBeenCalledTimes(ROOM_IN_LINE);
    expect(log).toHaveBeenCalledWith(expect.any(String), reason);

    log.mockClear();
    vi.advanceTimersByTime(180_000);

    expect(log.mock.calls).toStrictEqual([[expect.stringMatching(/lost.*: 3\.$/u)]]);
  });
});
