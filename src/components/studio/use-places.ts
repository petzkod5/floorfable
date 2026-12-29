import { useState } from "react";

import type { OpenPanel } from "./dock/use-open-panel.ts";
import type { Autosave } from "./saving/autosave.ts";
import type { Work } from "./saving/work.ts";

export type Place = "library" | "studio";
export type Places = { place: Place; enter: () => void; leave: () => void };
type LeftBehind = { panel: OpenPanel; autosave: Autosave<Work> };

export function usePlaces(first: Place, { panel, autosave }: LeftBehind): Places {
  const [place, setPlace] = useState<Place>(first);
  return {
    place,
    enter: () => setPlace("studio"),
    leave: () => {
      panel.close();
      autosave.hurry();
      setPlace("library");
    },
  };
}
