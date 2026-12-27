import type { Saving } from "./saving/use-saving.ts";
import { differs } from "./saving/work.ts";
import type { LeaveHome } from "./use-leave-home.ts";

type OpeningSteps<Loaded> = { leaveHome: LeaveHome; load: () => Promise<Loaded>; autosave: Saving["autosave"] };

export async function loadOnceSaved<Loaded>(steps: OpeningSteps<Loaded>, signal: AbortSignal): Promise<Loaded | null> {
  const { leaveHome, load, autosave } = steps;
  const leaving = await leaveHome(signal);
  if (leaving === "stay") {
    return null;
  }
  const before = autosave.work;
  const loaded = await load();
  const isChanged = leaving === "saved" && differs(before, autosave.work, "settled");
  return isChanged ? loadOnceSaved(steps, signal) : loaded;
}
