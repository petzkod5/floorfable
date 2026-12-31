import { firstValue } from "./redirect.ts";
import type { SearchParam } from "./redirect.ts";

export const LIBRARY = "/";
const NOT_SAVED_YET = "new";

export function addressOfFable(id: string | null): string {
  return `${LIBRARY}?${new URLSearchParams({ fable: id ?? NOT_SAVED_YET })}`;
}

export function fableInAddress(value: SearchParam): string | null {
  const id = firstValue(value);
  return id === NOT_SAVED_YET ? null : id;
}
