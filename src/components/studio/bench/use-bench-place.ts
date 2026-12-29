import { useLayoutEffect } from "react";

import { placeBench } from "./bench-place.ts";
import type { BenchPlace } from "./bench-place.ts";

export function useBenchPlace(bench: BenchPlace): void {
  useLayoutEffect(() => {
    const { style, dataset } = document.documentElement;
    const listeners = new AbortController();
    const place = (): void => {
      for (const [name, value] of Object.entries(placeBench(bench, innerWidth))) {
        style.setProperty(name, value);
      }
    };
    place();
    dataset["bench"] = bench.isHidden ? "hidden" : (bench.edge ?? "free");
    globalThis.addEventListener("resize", place, { signal: listeners.signal });
    return () => {
      listeners.abort();
      delete dataset["bench"];
    };
  }, [bench]);
}
