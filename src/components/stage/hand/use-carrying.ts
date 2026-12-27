import { useLayoutEffect, useMemo } from "react";

import { floorToArrange } from "../../../lib/house/floor-to-arrange.ts";
import type { House } from "../../../lib/house/house.ts";
import type { EntryRef } from "../entry.ts";
import { createPieceMoves } from "../piece-moves.ts";
import type { PieceMoves } from "../piece-moves.ts";
import type { Arranging } from "../plan/arranging.ts";
import type { FurnitureState } from "../use-furniture.ts";
import type { ViewMode } from "../view-mode.ts";
import type { Carrying, FurnitureWindowControl } from "./carrying.ts";
import { WalkHand } from "./walk-hand.ts";

type OnStage = {
  house: House;
  floor: number | null;
  mode: ViewMode;
  arranging: Arranging | null;
  furnitureWindow: FurnitureWindowControl;
};

export function useCarrying(
  { house, floor, mode, furnitureWindow, ...stage }: OnStage,
  { models }: FurnitureState,
  entry: EntryRef,
): { pieceMoves: PieceMoves; carrying: Carrying } {
  const pieceMoves = useMemo(() => createPieceMoves(), []);
  const hand = useMemo(() => new WalkHand(pieceMoves.coming), [pieceMoves]);
  const arranging = mode === "walk" ? stage.arranging : null;
  const piece = (models && arranging?.coming) ?? null;

  useLayoutEffect(() => {
    const level = house.levels[floor ?? -1];
    if (piece && level && floor !== null) {
      entry.current.skip = true;
      hand.take({ piece, index: floor, floor: floorToArrange(house, level) });
    } else {
      hand.empty();
    }
  }, [hand, house, floor, piece, entry]);

  return { pieceMoves, carrying: { hand, piece, arranging, furnitureWindow } };
}
