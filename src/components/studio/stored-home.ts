import type { Fable } from "../../lib/fable.ts";
import { openFable } from "../../lib/home/stored-home.ts";
import { groundFloor } from "./home.ts";
import type { Work } from "./saving/work.ts";

export { toStoredHome } from "../../lib/home/stored-home.ts";

export function workFromFable(fable: Fable): Work {
  const { home, view } = openFable(fable);
  return { home: { ...home, shown: groundFloor(home) }, view };
}
