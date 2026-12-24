import { shownFloor } from "../home.ts";
import type { Home } from "../home.ts";

export function warningsOf(home: Home): string[] {
  return [...shownFloor(home).plan.warnings, ...home.house.warnings];
}
