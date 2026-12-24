import { useSyncExternalStore } from "react";

import { pickQuality } from "../../lib/quality.ts";
import type { Device, Quality } from "../../lib/quality.ts";
import { announce, occlusionChoice, qualityChoice, subscribe } from "./choices.ts";

let isTooSlow = false;

export function useQuality(): Quality {
  return useSyncExternalStore(subscribe, currentQuality, () => "high");
}

export function useQualityChoice(): Quality | null {
  return useSyncExternalStore(subscribe, currentChoice, () => null);
}

export function chooseQuality(chosen: Quality | null): void {
  qualityChoice.set(chosen);
  occlusionChoice.set(null);
  announce();
}

export function mayLowerQuality(): boolean {
  return currentQuality() === "high" && currentChoice() === null;
}

export function lowerQuality(): void {
  isTooSlow = true;
  announce();
}

export function currentQuality(): Quality {
  return pickQuality({ chosen: currentChoice(), device: describeDevice(), tooSlow: isTooSlow });
}

function currentChoice(): Quality | null {
  return qualityChoice.get();
}

function describeDevice(): Device {
  return {
    touch: globalThis.matchMedia("(pointer: coarse)").matches,
    cores: navigator.hardwareConcurrency,
    memory: findMemory(),
  };
}

function findMemory(): number | undefined {
  if ("deviceMemory" in navigator && typeof navigator.deviceMemory === "number") {
    return navigator.deviceMemory;
  }
  return undefined;
}
