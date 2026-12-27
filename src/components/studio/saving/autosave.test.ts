import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { replaceUnlessChanged } from "../late-answers.ts";
import { Autosave } from "./autosave.ts";
import type { Outcome, Save, Scope } from "./desk.ts";

const LONG_ENOUGH = 60_000;

function differsByDay(before: string, after: string, scope: Scope): boolean {
  const [homeBefore] = before.split("@");
  const [homeAfter] = after.split("@");
  return scope === "settled" ? homeBefore !== homeAfter : before !== after;
}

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

  it("makes no Fable of a sample that was only opened", async () => {
    const { autosave, sent } = startSaving();
    autosave.openSaved("saved", { id: "flat", revision: 4 });
    autosave.openUnkept("sample");
    autosave.hurry();
    await vi.advanceTimersByTimeAsync(LONG_ENOUGH);

    expect(sent).toHaveLength(0);

    autosave.change("painted sample");
    await vi.advanceTimersByTimeAsync(LONG_ENOUGH);

    expect(sent).toMatchObject([{ revision: null, work: "painted sample" }]);
    expect(sent[0]?.id).not.toBe("flat");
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
    autosave.openNew("read", "meant for this reading");
    autosave.change("painted");
    await answer({ kind: "unsure" });

    expect(autosave.isUnsaved).toBe(true);
    expect(sent[1]).toStrictEqual(sent[0]);

    await answer({ kind: "saved", revision: 1 });
    await answer({ kind: "saved", revision: 2 });

    expect(sent.slice(2)).toMatchObject([
      { id: "meant for this reading", revision: 1, before: "read", work: "painted" },
    ]);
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

  it("asks where changes go when a duplicate is refused, instead of saving them in the original", async () => {
    const { autosave, sent, answer } = startSaving();
    autosave.openSaved("original", { id: "flat", revision: 3 });
    await autosave.copy((work) => `${work}, copied`);
    autosave.change("meant for the duplicate");
    await answer({ kind: "full" });

    expect(autosave.getState()).toMatchObject({ status: "copy-refused", fableId: "flat", copyStop: "full" });
    expect(autosave.work).toBe("meant for the duplicate");
    expect(sent).toHaveLength(1);

    autosave.keepOriginal();

    expect(sent.at(-1)).toMatchObject({ id: "flat", revision: 3, work: "meant for the duplicate" });
  });

  it("says that no duplicate was made when the last changes couldn't be saved first", async () => {
    const { autosave, sent, answer } = startSaving();
    autosave.openSaved("original", { id: "flat", revision: 3 });
    autosave.change("last change");
    const copied = autosave.copy((work) => `${work}, copied`);
    await vi.advanceTimersByTimeAsync(0);
    await answer({ kind: "unsure" });
    await copied;
    await answer({ kind: "saved", revision: 4 });

    expect(autosave.getState()).toMatchObject({ status: "saved", fableId: "flat", isCopyUnmade: true });
    expect(sent.every(({ id }) => id === "flat")).toBe(true);
  });

  it("keeps a name typed while a duplicate is made, for the duplicate only", async () => {
    const { autosave, sent, answer } = startSaving();
    autosave.whenCopying((before, after) => autosave.change(replaceUnlessChanged(autosave.work, before, after)));
    autosave.openSaved("Flat", { id: "flat", revision: 1 });
    autosave.change("Flat 2");
    const copied = autosave.copy((name) => `${name} copy`);

    expect(autosave.work).toBe("Flat 2 copy");

    autosave.change("Lake house");
    await vi.advanceTimersByTimeAsync(LONG_ENOUGH);
    await answer({ kind: "saved", revision: 2 });
    await copied;
    await answer({ kind: "saved", revision: 1 });

    expect(autosave.work).toBe("Lake house");
    expect(sent.map(({ work }) => work)).toStrictEqual(["Flat 2", "Flat 2 copy", "Lake house"]);
    expect(sent[2]).toMatchObject({ id: sent[1]?.id, revision: 1 });
  });

  it("can be finished with, and pauses between saves, while the day keeps playing", async () => {
    let minutes = 0;
    const saves: Save<string>[] = [];
    const send = async (save: Save<string>): Promise<Outcome> => {
      const { promise, resolve } = Promise.withResolvers<Outcome>();
      saves.push(save);
      setTimeout(() => resolve({ kind: "saved", revision: saves.length + 1 }), 40);
      return promise;
    };
    const autosave = new Autosave<string>("sample", { send, differs: differsByDay });
    autosave.openSaved("home@0", { id: "flat", revision: 1 });
    const day = setInterval(() => {
      minutes += 1;
      autosave.change(`home@${minutes}`);
    }, 16);
    await vi.advanceTimersByTimeAsync(100);
    const finished = autosave.finish();
    await vi.advanceTimersByTimeAsync(10_000);
    clearInterval(day);

    expect(saves.length).toBeLessThan(5);
    await expect(finished).resolves.toBe(true);
  });
});
