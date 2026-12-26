import { describe, expect, it } from "vitest";

import type { AccessSettings } from "../../lib/access-rules.ts";
import { SavedSettings } from "./saved-settings.ts";
import type { SaveAnswer, SettingChange } from "./saved-settings.ts";

function openSettings(saved: AccessSettings) {
  const answers: (() => void)[] = [];
  const server = { saved, isReachable: true };
  const settings = new SavedSettings(saved, {
    load: async () => {
      await Promise.resolve();
      return server.isReachable ? server.saved : null;
    },
    save: async (wanted: SettingChange) => {
      const { promise, resolve } = Promise.withResolvers<SaveAnswer>();
      if (server.isReachable) {
        server.saved = { ...server.saved, ...wanted };
      }
      const answer: SaveAnswer = server.isReachable ? { kind: "saved" } : { kind: "unsure", problem: "No answer" };
      answers.push(() => resolve(answer));
      return promise;
    },
  });
  return { server, settings, answers };
}

describe("the access settings in Admin", () => {
  it("shows both of two changes when the first answer comes last, and what another window saved since", async () => {
    const { server, settings, answers } = openSettings({ newAccounts: "invited", isSignInOn: true });
    const closing = settings.change({ newAccounts: "closed" });
    const turningOff = settings.change({ isSignInOn: false });
    answers[1]?.();
    await turningOff;

    expect(settings.getState()).toMatchObject({ settings: { isSignInOn: false }, saving: { newAccounts: "closed" } });

    server.saved = { ...server.saved, newAccounts: "open" };
    answers[0]?.();
    await closing;

    expect(settings.getState()).toStrictEqual({
      settings: { newAccounts: "open", isSignInOn: false },
      saving: {},
      problems: {},
    });
  });

  it("shows no settings while nobody can say whether a change was saved", async () => {
    const { server, settings, answers } = openSettings({ newAccounts: "invited", isSignInOn: true });
    server.isReachable = false;
    const turningOff = settings.change({ isSignInOn: false });
    answers[0]?.();
    await turningOff;

    expect(settings.getState().settings).toBeNull();

    server.isReachable = true;
    await settings.refresh();

    expect(settings.getState()).toStrictEqual({
      settings: { newAccounts: "invited", isSignInOn: true },
      saving: {},
      problems: { isSignInOn: "No answer" },
    });
  });
});
