import { useState } from "react";

import type { OpenPanel } from "../dock/use-open-panel.ts";

export type MenuPage = "start" | "floors" | "fables" | "plan" | "roof";
type Place = { page: MenuPage; cameFrom: MenuPage | null };

export type HomeMenuControl = Place & {
  isOpen: boolean;
  toggle: () => void;
  close: () => void;
  offerFloors: () => void;
  offerFables: () => void;
  goTo: (page: MenuPage) => void;
  goBack: () => void;
};

const START: Place = { page: "start", cameFrom: null };

export function useHomeMenu(panel: OpenPanel): HomeMenuControl {
  const [place, setPlace] = useState(START);

  function openAt(page: MenuPage): void {
    setPlace({ page, cameFrom: null });
    panel.open("home");
  }

  return {
    ...place,
    isOpen: panel.name === "home",
    toggle: () => {
      setPlace(START);
      panel.toggle("home");
    },
    close: panel.close,
    offerFloors: () => openAt("floors"),
    offerFables: () => openAt("fables"),
    goTo: (page) => setPlace({ page, cameFrom: null }),
    goBack: () => setPlace({ page: "start", cameFrom: place.page }),
  };
}
