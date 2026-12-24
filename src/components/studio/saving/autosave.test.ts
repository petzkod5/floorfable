import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { Autosave } from "./autosave.ts";
import type { Outcome, Save } from "./desk.ts";

const LONG_ENOUGH = 60_000;

function startSaving() {
  const sent: Save<string>[] = [];
  const answers: ((outcome: Outcome) => void)[] = [];
  const send = async (save: Save<string>): Promise<Outcome> => {
    const { promise, resolve } = Promise.withResolvers<Outcome>();
    sent.push(save);
    answers.push(resolve);
    return promise;
  };
  const autosave = new Autosave<string>("sample", { send, differs: (before, after) => before !== after });
  const answer = async (outcome: Outcome) => {
    answers.shift()?.(outcome);
    await vi.advanceTimersByTimeAsync(LONG_ENOUGH);
  };
  return { autosave, sent, answer };
}

describe("saving by itself", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("sends one save at a time, and what changed meanwhile in the next one", async () => {
    const { autosave, sent, answer } = startSaving();
    autosave.openSaved("saved", { id: "flat", revision: 4 });
    autosave.change("red");
    await vi.advanceTimersByTimeAsync(LONG_ENOUGH);
    autosave.change("green");
    autosave.change("blue");
    autosave.hurry();

    expect(sent).toHaveLength(1);

    await answer({ kind: "saved", revision: 5 });
    await answer({ kind: "saved", revision: 6 });

    expect(sent).toMatchObject([
      { id: "flat", revision: 4, before: "saved", work: "red" },
      { id: "flat", revision: 5, before: "red", work: "blue" },
    ]);
    expect(autosave.getState().status).toBe("saved");
  });

  it("repeats a save without a reply exactly as it was, before it sends anything newer", async () => {
    const { autosave, sent, answer } = startSaving();
    autosave.openNew("read");
    autosave.change("painted");
    await answer({ kind: "unsure" });

    expect(autosave.isUnsaved).toBe(true);
    expect(sent[1]).toStrictEqual(sent[0]);

    await answer({ kind: "saved", revision: 1 });
    await answer({ kind: "saved", revision: 2 });

    expect(sent.slice(2)).toMatchObject([{ id: sent[0]?.id, revision: 1, before: "read", work: "painted" }]);
    expect(autosave.isUnsaved).toBe(false);
  });

  it("never lets a late reply for one home touch the next one", async () => {
    const { autosave, sent, answer } = startSaving();
    autosave.openSaved("first home", { id: "first", revision: 8 });
    autosave.change("first home, painted");
    await vi.advanceTimersByTimeAsync(LONG_ENOUGH);
    autosave.openSaved("second home", { id: "second", revision: 1 });
    autosave.change("second home, painted");
    await answer({ kind: "saved", revision: 9 });

    expect(sent.at(-1)).toMatchObject({ id: "second", revision: 1, before: "second home" });
  });

  it("stops after a newer version turned up, until the person keeps this one as a duplicate", async () => {
    const { autosave, sent, answer } = startSaving();
    autosave.openSaved("mine", { id: "flat", revision: 1 });
    autosave.change("my changes");
    await vi.advanceTimersByTimeAsync(LONG_ENOUGH);
    await answer({ kind: "outdated" });
    autosave.change("more changes");
    autosave.hurry();
    await vi.advanceTimersByTimeAsync(LONG_ENOUGH);

    expect(sent).toHaveLength(1);
    await expect(autosave.finish()).resolves.toBe(false);

    const keepBoth = async (outcome: Outcome) => {
      await autosave.copy((work) => `${work}, copied`);
      await answer(outcome);
      return autosave.getState().status;
    };

    await expect(keepBoth({ kind: "full" })).resolves.toBe("outdated");
    expect(autosave.work).toBe("more changes");
    await expect(keepBoth({ kind: "saved", revision: 1 })).resolves.not.toBe("outdated");
    expect(sent.at(-1)).not.toMatchObject({ id: "flat" });
  });
});
