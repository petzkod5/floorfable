import { useState } from "react";

import { middleOf } from "../../../lib/plan/geometry.ts";
import type { Units } from "../../../lib/plan/units.ts";
import type { OpeningBoard, WallBoard } from "../../stage/draw/drawing.ts";
import { panelId } from "../dock/use-open-panel.ts";
import type { Homes } from "../use-homes.ts";
import type { Sheet } from "./edit-for-draft.ts";
import { useOpenings } from "./use-openings.ts";
import type { OpeningsControl } from "./use-openings.ts";
import { useWalls } from "./use-walls.ts";
import type { WallsControl } from "./use-walls.ts";

type Chosen = { storey: number; room: number };
type ChoiceOptions = { homes: Homes; sheet: Sheet | null; units: Units };
export type Choice = {
  room: number | null;
  choose: (room: number | null) => void;
  walls: WallsControl;
  wallBoard: WallBoard;
  openings: OpeningsControl;
  openingBoard: OpeningBoard;
};

export function useChoice({ homes, sheet, units }: ChoiceOptions, say: (text: string) => void): Choice {
  const [chosen, setChosen] = useState<Chosen | null>(null);
  const floor = sheet?.floor ?? null;
  const sketch = sheet?.sketch ?? null;
  const walls = useWalls({ homes, floor, sketch, units }, say);
  const openings = useOpenings({ homes, floor, sketch, units }, say);
  const isHere = chosen !== null && chosen.storey === floor && chosen.room < (sketch?.rooms.length ?? 0);

  function chooseRoom(room: number | null): void {
    const { house, shown } = homes.home;
    const storey = floor ?? house.levels[shown ?? -1]?.storey;
    setChosen(room === null || storey === undefined ? null : { storey, room });
  }

  return {
    room: isHere ? chosen.room : null,
    choose: (room) => {
      walls.choose(null);
      openings.choose(null);
      chooseRoom(room);
    },
    walls,
    wallBoard: {
      all: walls.all,
      chosen: walls.chosen,
      onChoose: (wall) => {
        chooseRoom(null);
        openings.choose(null);
        walls.choose(wall && middleOf(wall.line));
      },
      onRemove: (wall) => {
        walls.remove(wall);
      },
      onLeave: focusPanel,
    },
    openings,
    openingBoard: {
      all: openings.all,
      chosen: openings.chosen,
      front: openings.front,
      onChoose: (opening) => {
        chooseRoom(null);
        walls.choose(null);
        openings.choose(opening && middleOf(opening));
      },
      onRemove: (opening) => {
        openings.remove(opening);
      },
      onLeave: focusPanel,
    },
  };
}

function focusPanel(): void {
  document.querySelector<HTMLElement>(`#${panelId("draw")}`)?.focus();
}
