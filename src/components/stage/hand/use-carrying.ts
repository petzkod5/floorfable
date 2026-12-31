import { useLayoutEffect, useMemo } from "react";

import type { ArrangedPiece } from "../../../lib/arrangement.ts";
import { floorToArrange } from "../../../lib/house/floor-to-arrange.ts";
import type { House } from "../../../lib/house/house.ts";
import type { Level } from "../../../lib/house/level.ts";
import type { FloorToArrange } from "../../../lib/plan/furniture/arrange.ts";
import { useIsTouch } from "../../use-is-touch.ts";
import type { Decorating } from "../edit/editing.ts";
import type { EntryRef } from "../entry.ts";
import { createPieceMoves } from "../piece-moves.ts";
import type { PieceMoves } from "../piece-moves.ts";
import type { Arranging } from "../plan/arranging.ts";
import type { FurnitureState } from "../use-furniture.ts";
import type { ViewMode } from "../view-mode.ts";
import { inHandOf, unitsOf } from "./carrying.ts";
import type { Carrying, FurnitureWindowControl, Lifted, Surroundings } from "./carrying.ts";
import { useSight } from "./use-sight.ts";
import { WalkHand } from "./walk-hand.ts";

type OnStage = {
  house: House;
  floor: number | null;
  mode: ViewMode;
  decorating: Decorating;
  arranging: Arranging | null;
  furnitureWindow: FurnitureWindowControl;
};

export function useCarrying(
  { house, floor, mode, decorating, furnitureWindow, ...stage }: OnStage,
  { models }: FurnitureState,
  entry: EntryRef,
): { pieceMoves: PieceMoves; carrying: Carrying } {
  const isTouch = useIsTouch();
  const pieceMoves = useMemo(() => createPieceMoves(), []);
  const hand = useMemo(() => new WalkHand(pieceMoves), [pieceMoves]);
  const arranging = mode === "walk" ? stage.arranging : null;
  const piece = models && inHandOf(arranging);
  const units = unitsOf(arranging);

  const level = levelOnShow(house, floor, arranging !== null && models !== null);
  const ground = useMemo(() => (level ? floorToArrange(house, level) : null), [house, level]);
  const lifted = useLifted(ground, floor, arranging?.taken ?? null);

  useLayoutEffect(() => {
    if (piece && ground && floor !== null) {
      entry.current.skip = true;
      hand.take({ piece, lifted, index: floor, floor: ground, units });
    } else {
      hand.empty();
    }
  }, [hand, ground, floor, piece, lifted, units, entry]);

  const isHandFree = ground !== null && !isTouch && !isOccupied(piece, furnitureWindow, decorating);
  const sight = useSight(isHandFree ? ground : null, level?.placed);
  const around = surroundingsOn(level, ground);
  return { pieceMoves, carrying: { hand, piece, lifted, sight, isHandFree, around, arranging, furnitureWindow } };
}

function levelOnShow({ levels }: House, floor: number | null, isArranging: boolean): Level | undefined {
  return isArranging && floor !== null ? levels[floor] : undefined;
}

function surroundingsOn(level: Level | undefined, floor: FloorToArrange | null): Surroundings | null {
  return level && floor ? { floor, walls: level.placed.walls } : null;
}

function useLifted(ground: FloorToArrange | null, floor: number | null, taken: ArrangedPiece | null): Lifted | null {
  const index = ground?.onShow.pieces.findIndex(({ id }) => id === taken?.id) ?? -1;
  return useMemo(() => (floor === null || index === -1 ? null : { floor, index }), [floor, index]);
}

function isOccupied(
  piece: ArrangedPiece | null,
  { isOpen }: FurnitureWindowControl,
  { editor, choice }: Decorating,
): boolean {
  const isPainting = editor?.isOn === true || (choice !== null && choice.step !== "wheel");
  return piece !== null || isOpen || isPainting;
}
