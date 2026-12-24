import type { RefObject } from "react";

export type Entry = { progress: number; climbing: boolean; isUnderRoof: boolean; skip: boolean };
export type EntryRef = RefObject<Entry>;

export function inTheAir(): Entry {
  return { progress: 0, climbing: false, isUnderRoof: false, skip: false };
}

export function onTheGround(): Entry {
  return { progress: 1, climbing: false, isUnderRoof: true, skip: true };
}
