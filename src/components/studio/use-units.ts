import { useState, useSyncExternalStore } from "react";

import { UNITS } from "../../lib/plan/units.ts";
import type { Units } from "../../lib/plan/units.ts";
import { announce, subscribe } from "../quality/choices.ts";
import { SavedChoice } from "../quality/saved-choice.ts";

type OwnUnits = { homeId: string; units: Units };
type UnitsControl = { units: Units; change: (units: Units) => void; restore: (homeId: string, units: Units) => void };

const REGIONS_IN_FEET = new Set(["US", "LR", "MM"]);

const lastChoice = new SavedChoice("floorfable.units", UNITS);

export function useUnits(homeId: string): UnitsControl {
  const usual = useSyncExternalStore<Units>(subscribe, usualUnits, () => "ft");
  const [own, setOwn] = useState<OwnUnits | null>(null);

  function restore(id: string, units: Units): void {
    setOwn({ homeId: id, units });
  }

  function change(units: Units): void {
    lastChoice.set(units);
    announce();
    restore(homeId, units);
  }

  return { units: own?.homeId === homeId ? own.units : usual, change, restore };
}

function usualUnits(): Units {
  return lastChoice.get() ?? unitsOfLanguage(navigator.language);
}

function unitsOfLanguage(language: string): Units {
  const { region = "" } = new Intl.Locale(language).maximize();
  return REGIONS_IN_FEET.has(region) ? "ft" : "m";
}
