import { uniform } from "three/tsl";

export const isReliefShown = uniform(true);

export function showRelief(isShown: boolean): void {
  isReliefShown.value = isShown;
}
