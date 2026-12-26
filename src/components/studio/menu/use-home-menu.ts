import { useState } from "react";

import type { OpenPanel } from "../dock/use-open-panel.ts";

export type MenuPage = "start" | "floors" | "fables" | "plan" | "roof";
type Place = { page: MenuPage; cameFrom: MenuPage | null; showsOutside: boolean };

export type HomeMenuControl = Place & {
  isOpen: boolean;
  toggle: () => void;
  close: () => void;
  offerFloors: () => void;
  offerFables: () => void;
  goTo: (page: MenuPage) => void;
  goBack: () => void;
  showOutside: (isWanted: boolean) => void;
};

const START: Place = { page: "start", cameFrom: null, showsOutside: false };

export function useHomeMenu(panel: OpenPanel): HomeMenuControl {
  const [place, setPlace] = useState(START);

  function openAt(page: MenuPage): void {
    setPlace({ ...START, page });
    panel.open("home");
  }

  return {
    ...place,
    isOpen: panel.name === "home",
    showsOutside: panel.name === "home" && place.showsOutside,
    toggle: () => {
      setPlace(START);
      panel.toggle("home");
    },
    close: panel.close,
    offerFloors: () => openAt("floors"),
    offerFables: () => openAt("fables"),
    goTo: (page) => setPlace({ ...START, page }),
    goBack: () => setPlace({ ...START, cameFrom: place.page }),
    showOutside: (showsOutside) => setPlace((now) => ({ ...now, showsOutside })),
  };
}
