import { useState } from "react";

import { buildReadyHome } from "../../../lib/actions/ready-homes.ts";
import type { ReadyHome } from "../../../lib/actions/ready-homes.ts";
import { wantedOf } from "../../../lib/draw/opening-draft.ts";
import type { OpeningDraft } from "../../../lib/draw/opening-draft.ts";
import { shortReason } from "../../../lib/draw/short-reason.ts";
import type { WallDraft } from "../../../lib/draw/wall-draft.ts";
import type { RoomKind } from "../../../lib/plan/schema.ts";
import type { Units } from "../../../lib/plan/units.ts";
import { isOpeningDraft, isWallDraft } from "../../stage/draw/drawing.ts";
import type { Draft, Drawing } from "../../stage/draw/drawing.ts";
import type { OpenPanel } from "../dock/use-open-panel.ts";
import type { HomeEdit } from "../home-history.ts";
import type { Homes } from "../use-homes.ts";
import { toolFor } from "./building-tasks.ts";
import type { BuildingTask } from "./building-tasks.ts";
import { describeEffects, describeShift } from "./describe-effects.ts";
import { editForDraft, storeyAddedBy } from "./edit-for-draft.ts";
import type { Sheet } from "./edit-for-draft.ts";
import { spotAfter } from "./edit-for-wall.ts";
import { useChoice } from "./use-choice.ts";
import type { Choice } from "./use-choice.ts";
import type { FloorStarter } from "./use-new-floor.ts";
import type { OpeningsControl } from "./use-openings.ts";
import { useSheet } from "./use-sheet.ts";
import { buildWith, PREVIEW } from "./use-walls.ts";
import type { WallsControl } from "./use-walls.ts";

type DrawingOptions = {
  homes: Homes;
  panel: OpenPanel;
  isPaused: boolean;
  units: Units;
  say: (text: string) => void;
};
type Perform = (edit: HomeEdit, done: string) => boolean;
export type DrawingControl = Sheet &
  FloorStarter & {
    board: Drawing;
    home: Homes["home"];
    task: BuildingTask;
    chosen: number | null;
    walls: WallsControl;
    openings: OpeningsControl;
    changeKind: (kind: RoomKind) => void;
    choose: (room: number | null) => void;
    perform: Perform;
    beginWith: (ready: ReadyHome) => void;
    say: (text: string) => void;
  };

export type DrawingDesk = {
  drawing: DrawingControl | null;
  begin: (task: BuildingTask, room?: number) => void;
};

const DONE: Record<Exclude<Draft, WallDraft | OpeningDraft>["kind"], string> = {
  room: "Added the room",
  move: "Moved the room",
  divide: "Divided the room",
  close: "Filled in the wall",
};

export function useDrawing({ homes, panel, isPaused, units, say }: DrawingOptions): DrawingDesk {
  const [task, setTask] = useState<BuildingTask>("choose");
  const [kind, setKind] = useState<RoomKind>("living");
  const { home, mode, changeMode } = homes;
  const isOpen = panel.name === "draw" && !isPaused && mode === "plan";
  const { sheet, starter } = useSheet(home, kind, isOpen);
  const choice = useChoice({ homes, sheet, units }, say);

  function begin(next: BuildingTask, wanted?: number): void {
    setTask(next);
    if (next !== "stairs" || wanted !== undefined) {
      choice.choose(wanted ?? null);
    }
    if (mode !== "plan") {
      changeMode("plan");
    }
    panel.open("draw");
  }

  if (!sheet) {
    return { drawing: null, begin };
  }

  const { isEmpty } = sheet;
  const { room, choose, walls, openings } = choice;
  const perform = performerFor(homes, say);
  const board: Drawing = {
    sketch: sheet.sketch,
    isEmpty,
    traced: sheet.traced,
    tool: isEmpty ? "room" : toolFor(task),
    chosen: room,
    walls: choice.wallBoard,
    openings: choice.openingBoard,
    onChoose: choose,
    onDraw: (draft) => draw(draft, { sheet, choice, units, perform }),
    onSay: say,
    build: (draft) => buildWith(homes, editForDraft(sheet, draft), sheet.floor),
  };
  const drawing: DrawingControl = {
    ...sheet,
    board,
    home,
    task,
    chosen: room,
    walls,
    openings,
    changeKind: setKind,
    choose,
    perform,
    ...starter,
    beginWith: (ready) => {
      setTask("choose");
      say(beginWith(homes, ready));
    },
    say,
  };
  return { drawing, begin };
}

type Drawer = { sheet: Sheet; choice: Choice; units: Units; perform: Perform };

function draw(draft: Draft, { sheet, choice, units, perform }: Drawer): void {
  const edit = editForDraft(sheet, draft);
  if (isWallDraft(draft)) {
    if (choice.walls.change(edit, spotAfter(draft))) {
      choice.wallBoard.onChoose(null);
      choice.walls.choose(spotAfter(draft));
    }
    return;
  }
  if (isOpeningDraft(draft)) {
    const wanted = wantedOf(draft);
    if (choice.openings.change(edit, wanted)) {
      choice.openingBoard.onChoose(choice.openings.find(wanted));
    }
    return;
  }
  const isDone = perform(edit, wordsFor(draft, units));
  if (isDone && draft.kind !== "close") {
    choice.choose(draft.kind === "room" ? sheet.sketch.rooms.length : draft.room);
  }
}

function wordsFor(draft: Exclude<Draft, WallDraft | OpeningDraft>, units: Units): string {
  return draft.kind === "move" ? `${DONE.move} ${describeShift(draft.by, units)}` : DONE[draft.kind];
}

function beginWith({ takeFrom, latest }: Homes, ready: ReadyHome): string {
  const words = `began with a ${ready.name.toLowerCase()}`;
  takeFrom(crypto.randomUUID(), buildReadyHome(ready, latest()), { words, storey: null });
  return `You ${words}`;
}

function performerFor({ edit, changeFloor, latest, isPreview = false }: Homes, say: (text: string) => void): Perform {
  return (next, done) => {
    if (isPreview) {
      say(PREVIEW);
      return false;
    }
    const before = latest();
    const refusal = edit(next);
    say(refusal ? shortReason(refusal.message) : `${done}${describeEffects(next, before, latest())}`);
    const added = refusal ? null : storeyAddedBy(next);
    if (added !== null) {
      changeFloor(latest().floors.findIndex(({ storey }) => storey === added));
    }
    return refusal === null;
  };
}
