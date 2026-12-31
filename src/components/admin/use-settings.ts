import { useMemo, useSyncExternalStore } from "react";

import type { AccessSettings } from "../../lib/access-rules.ts";
import { explainProblem, wasRefused } from "../explain-problem.ts";
import { loadSettings, saveSetting } from "./admin-api.ts";
import { SavedSettings } from "./saved-settings.ts";
import type { SaveAnswer, SettingChange, SettingsState } from "./saved-settings.ts";
import { useReturn } from "./use-return.ts";

export type SettingsControl = SettingsState & Pick<SavedSettings, "change" | "refresh">;

export function useSettings(settings: AccessSettings): SettingsControl {
  const saved = useMemo(() => new SavedSettings(settings, { load, save }), [settings]);
  const state = useSyncExternalStore(saved.subscribe, saved.getState, saved.getState);
  const { change, refresh } = saved;
  useReturn(refresh);
  return { ...state, change, refresh };
}

async function load(): Promise<AccessSettings | null> {
  try {
    return await loadSettings();
  } catch (error) {
    explainProblem(error);
    return null;
  }
}

async function save(wanted: SettingChange): Promise<SaveAnswer> {
  try {
    await saveSetting(wanted);
    return { kind: "saved" };
  } catch (error) {
    const problem = explainProblem(error);
    return wasRefused(error)
      ? { kind: "refused", problem: `That wasn't saved. ${problem}` }
      : { kind: "unsure", problem: `That may not have been saved. ${problem}` };
  }
}
