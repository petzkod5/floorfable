import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { NO_ANSWERS } from "../../../lib/design/taste.ts";
import { TasteDesk } from "./taste-desk.ts";

const LONG_ENOUGH = 60_000;
const SAVED = { status: 204 };
const SIGNED_OUT = { status: 401, error: "Sign in." };
const BUSY = { status: 503, error: "Busy." };
const INVALID = { status: 400, error: "Too long." };
const GONE = { status: 404, error: "Gone.", reason: "gone" };

async function changeWhen(...replies: { status: number }[]) {
  const send = vi.fn<typeof fetch>();
  for (const { status, ...content } of replies) {
    send.mockResolvedValueOnce(new Response(status === 204 ? null : JSON.stringify(content), { status }));
  }
  vi.stubGlobal("fetch", send);
  const desk = new TasteDesk("flat", { ownerId: "me", onSignedOut: vi.fn<() => void>() });
  const change = async (notes: string) => {
    desk.change({ answers: { ...NO_ANSWERS, notes } });
    await vi.advanceTimersByTimeAsync(LONG_ENOUGH);
  };
  await change("first");
  return { desk, send, change };
}

describe("saving design answers", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it("tries again until a failure has passed", async () => {
    const { desk, send } = await changeWhen(SIGNED_OUT, BUSY, SAVED);

    expect(send).toHaveBeenCalledTimes(3);
    await expect(desk.finish()).resolves.toBe(true);
  });

  it("stops for good once the Fable is gone, and until the next change after any other refusal", async () => {
    const { desk, send, change } = await changeWhen(INVALID, GONE);

    await expect(desk.finish()).resolves.toBe(false);
    expect(send).toHaveBeenCalledOnce();

    await change("second");
    await change("third");

    await expect(desk.finish()).resolves.toBe(false);
    expect(send).toHaveBeenCalledTimes(2);
    expect(desk.getState()).toMatchObject({ status: "gone", profile: { answers: { notes: "third" } } });
  });
});
