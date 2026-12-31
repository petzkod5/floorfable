import { useState } from "react";

import type { OpenPanel } from "../dock/use-open-panel.ts";

export type MenuPage = "start" | "floors" | "plan";
type Place = { page: MenuPage; cameFrom: MenuPage | null };

export type HomeMenuControl = Place & {
  isOpen: boolean;
  toggle: () => void;
  close: () => void;
  openAt: (page: MenuPage) => void;
  offerFloors: () => void;
  goTo: (page: MenuPage) => void;
  goBack: () => void;
};

const START: Place = { page: "start", cameFrom: null };

export function useHomeMenu(panel: OpenPanel, onComeIn: () => void): HomeMenuControl {
  const [place, setPlace] = useState(START);

  function openAt(page: MenuPage): void {
    setPlace({ ...START, page });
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
    openAt,
    offerFloors: () => {
      onComeIn();
      openAt("floors");
    },
    goTo: (page) => setPlace({ ...START, page }),
    goBack: () => setPlace({ ...START, cameFrom: place.page }),
  };
}
