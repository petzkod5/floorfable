import { useState } from "react";

import { useIsTouch } from "../../use-is-touch.ts";
import type { StudioParts } from "../studio-parts.ts";
import { findInStudio } from "./find-in-studio.ts";
import type { Found } from "./find-in-studio.ts";

export type Finding = {
  query: string;
  text: string;
  found: Found[];
  at: number;
  search: (text: string) => void;
  step: (by: number) => void;
  point: (index: number) => void;
  run: (item: Found | undefined) => void;
};

export function useFinding(studio: StudioParts): Finding {
  const [text, setText] = useState("");
  const [chosen, setChosen] = useState(0);
  const hasMouse = !useIsTouch();
  const query = text.trim();
  const found = query === "" ? [] : findInStudio(query, studio, hasMouse);
  const at = Math.min(chosen, Math.max(found.length - 1, 0));

  function search(next: string): void {
    setText(next);
    setChosen(0);
  }

  return {
    query,
    text,
    found,
    at,
    search,
    step: (by) => setChosen((at + by + found.length) % Math.max(found.length, 1)),
    point: setChosen,
    run: (item) => {
      if (item && item.isOff !== true) {
        search("");
        item.run();
      }
    },
  };
}
