import { useSyncExternalStore } from "react";

import type { Autosave } from "./autosave.ts";
import type { SaveState } from "./desk.ts";
import type { Work } from "./work.ts";

export function useSaveState<Part>(autosave: Autosave<Work>, read: (state: SaveState) => Part): Part {
  const readNow = (): Part => read(autosave.getState());
  return useSyncExternalStore(autosave.subscribe, readNow, readNow);
}
