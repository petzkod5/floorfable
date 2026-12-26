import { lazy } from "react";
import type { LazyExoticComponent } from "react";

import type { Stage } from "./stage/Stage.tsx";

export type LazyStage = LazyExoticComponent<typeof Stage>;

export function lazyStage(): LazyStage {
  return lazy(async () => {
    const loaded = await import("./stage/Stage.tsx");
    return { default: loaded.Stage };
  });
}
