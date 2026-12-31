import { copyOf } from "../../../lib/plan/furniture/new-piece.ts";
import { useSavedRecord } from "../../saved-record.ts";
import { useShortcuts } from "../dock/use-shortcuts.ts";
import type { StudioParts } from "../studio-parts.ts";
import { hotbar, isSameItem, keepInBar, nameOfItem, pieceItem } from "./hotbar.ts";
import type { BarItem } from "./hotbar.ts";

export type BarSlot = { number: number; item: BarItem | null; name: string; isInHand: boolean; use: () => void };

export function useHotbar(studio: StudioParts): BarSlot[] {
  const { settings, decorating } = studio;
  const inHand = itemInHand(studio);
  const slots = useSavedRecord(hotbar).map((item, index) => ({
    number: index + 1,
    item,
    name: item === null ? "Empty" : nameOfItem(item, settings.units),
    isInHand: isSameItem(item, inHand),
    use: () => takeFrom(index, studio),
  }));
  const hasKeys = settings.hasSingleKeys && decorating.choice?.step !== "wheel";
  useShortcuts(hasKeys ? slots.map(({ number, use }) => ({ shortcut: String(number), use })) : []);
  return slots;
}

function takeFrom(index: number, studio: StudioParts): void {
  const { panel, decorating, settings, say } = studio;
  const pointed = pointedItem(studio);
  if (pointed) {
    keepInBar(pointed, index);
    say(`${nameOfItem(pointed, settings.units)} is on ${index + 1} now`);
    return;
  }
  const isBusy = panel.name !== null || decorating.choice !== null;
  const item = hotbar.get()[index] ?? null;
  if (item === null) {
    say(`Nothing is on ${index + 1} yet. Point at a piece or a color and press ${index + 1} to keep it here.`);
  } else if (!isBusy) {
    takeInHand(item, studio);
  }
}

function pointedItem({ panel, adding, decorating: { choice } }: StudioParts): BarItem | null {
  if (panel.name === "add") {
    return adding.pointed && pieceItem(adding.pointed);
  }
  return choice?.step === "colors" && choice.trying ? { kind: "paint", color: choice.trying.color } : null;
}

function itemInHand({ arranging, decorating: { editor } }: StudioParts): BarItem | null {
  if (editor?.isOn === true && editor.paint) {
    return { kind: "paint", color: editor.paint.color };
  }
  return arranging?.coming ? pieceItem(arranging.coming) : null;
}

function takeInHand(item: BarItem, studio: StudioParts): void {
  const { arranging, adding, decorating } = studio;
  const isInHand = isSameItem(item, itemInHand(studio));
  if (item.kind === "piece") {
    if (isInHand) {
      arranging?.onPutAway();
    } else {
      adding.onPick(copyOf(item.piece), true);
    }
  } else if (isInHand) {
    decorating.editor?.onPutAway();
  } else {
    decorating.editor?.onPick({ color: item.color }, null);
  }
}
