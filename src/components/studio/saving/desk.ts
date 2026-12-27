import type { Refusal } from "../../../lib/api-replies.ts";
import { itemAt } from "../../../lib/item-at.ts";

export type SavedAs = { id: string; revision: number };
export type Save<Work> = {
  saveId: string;
  id: string;
  revision: number | null;
  before: Work | null;
  work: Work;
  copyOf: string | null;
};
export type Scope = "home" | "settled" | "all";
export type Stop = Refusal | "signed-out" | "refused" | "copy-refused";
export type Outcome = { kind: "saved"; revision: number } | { kind: "unsure" } | { kind: Stop; why?: string };
export type SaveStatus = "unkept" | "saving" | "saved" | "retrying" | Stop;
export type SaveState = {
  status: SaveStatus;
  fableId: string | null;
  why: string | null;
  copyStop: Stop | null;
  isNewCopy: boolean;
  isCopyUnmade: boolean;
};

type Place<Work> = { id: string; revision: number | null; kept: Work | null; stop: Stop | null };
export type Desk<Work> = Place<Work> & {
  now: Work;
  save: Save<Work> | null;
  sending: Promise<void> | null;
  copying: Work | null;
  copiedFrom: { original: Work; place: Place<Work> } | null;
  why: string | null;
  isHeld: boolean;
  copyStop: Stop | null;
  isNewCopy: boolean;
  isCopyUnmade: boolean;
  failures: number;
  retryAt: number;
  changedAt: number;
  waitingSince: number | null;
};
type FirstWork<Work> = Pick<Desk<Work>, "now" | "kept"> & Partial<SavedAs>;

const PAUSES_MS = [2000, 4000, 8000, 16_000, 30_000, 60_000];

export function newDesk<Work>(first: FirstWork<Work>): Desk<Work> {
  return {
    id: crypto.randomUUID(),
    revision: null,
    stop: null,
    save: null,
    sending: null,
    copying: null,
    copiedFrom: null,
    why: null,
    isHeld: false,
    copyStop: null,
    isNewCopy: false,
    isCopyUnmade: false,
    failures: 0,
    retryAt: 0,
    changedAt: -Infinity,
    waitingSince: null,
    ...first,
  };
}

export function copyOf<Work>({ id, revision, kept, now, stop }: Desk<Work>, original: Work, copied: Work): Desk<Work> {
  const desk = newDesk({ now, kept: null });
  const copiedFrom = { original, place: { id, revision, kept, stop } };
  return { ...desk, save: { ...packed({ ...desk, now: copied }), copyOf: revision === null ? null : id }, copiedFrom };
}

export function packed<Work>(desk: Desk<Work>): Save<Work> {
  const { id, revision, kept } = desk;
  return { saveId: crypto.randomUUID(), id, revision, before: kept, work: workToSave(desk), copyOf: null };
}

export function workToSave<Work>({ copying, now }: Desk<Work>): Work {
  return copying ?? now;
}

export function revise<Work>(desk: Desk<Work>, changes: Partial<Desk<Work>>): void {
  Object.assign(desk, changes);
}

export function describeDesk<Work>(desk: Desk<Work>, isUnsaved: boolean): SaveState {
  const { id, revision, stop, why, copyStop, isNewCopy, isCopyUnmade } = desk;
  const fableId = revision === null && stop !== "outdated" ? null : id;
  return { status: statusOf(desk, isUnsaved), fableId, why, copyStop, isNewCopy, isCopyUnmade };
}

function statusOf<Work>({ stop, failures, revision }: Desk<Work>, isUnsaved: boolean): SaveStatus {
  if (stop) {
    return stop;
  }
  if (isUnsaved) {
    return failures > 0 ? "retrying" : "saving";
  }
  return revision === null ? "unkept" : "saved";
}

export function isSameState(first: SaveState, second: SaveState): boolean {
  return (
    first.status === second.status &&
    first.fableId === second.fableId &&
    first.why === second.why &&
    first.copyStop === second.copyStop &&
    first.isNewCopy === second.isNewCopy &&
    first.isCopyUnmade === second.isCopyUnmade
  );
}

export function pauseAfter(failures: number): number {
  return itemAt(PAUSES_MS, Math.min(failures, PAUSES_MS.length) - 1);
}
