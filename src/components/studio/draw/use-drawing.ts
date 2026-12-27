import { useState } from "react";

import { buildReadyHome } from "../../../lib/actions/ready-homes.ts";
import type { ReadyHome } from "../../../lib/actions/ready-homes.ts";
import { shortReason } from "../../../lib/draw/short-reason.ts";
import type { RoomKind } from "../../../lib/plan/schema.ts";
import type { Draft, DrawTool, Drawing } from "../../stage/draw/drawing.ts";
import type { HomeEdit } from "../home-history.ts";
import type { Homes } from "../use-homes.ts";
import { editForDraft, storeyAddedBy } from "./edit-for-draft.ts";
import type { Sheet } from "./edit-for-draft.ts";
import type { FloorStarter } from "./use-new-floor.ts";
import { useSheet } from "./use-sheet.ts";

type DrawingOptions = { homes: Homes; isOpen: boolean; say: (text: string) => void };
type Chosen = { storey: number; room: number };
type Perform = (edit: HomeEdit, done: string, refused?: string) => boolean;
export type DrawingControl = Sheet &
  FloorStarter & {
    board: Drawing;
    home: Homes["home"];
    tool: DrawTool;
    chosen: number | null;
    changeTool: (tool: DrawTool) => void;
    changeKind: (kind: RoomKind) => void;
    choose: (room: number | null) => void;
    perform: Perform;
    beginWith: (ready: ReadyHome) => void;
    say: (text: string) => void;
  };

const DONE: Record<Draft["kind"], string> = {
  room: "Added the room",
  move: "Moved the room",
  divide: "Divided the room",
  opening: "Put it in the wall",
  close: "Closed the wall",
};
const NO_PLACE = "There's no wall there, or not enough of it is free. Point at the middle of a free stretch";
const NOTHING_THERE = "There's no door, window or passage there. Click right on one";
const REFUSED: Partial<Record<Draft["kind"], string>> = { opening: NO_PLACE, close: NOTHING_THERE };
const PREVIEW = "Keep or discard the design before you change the rooms";

export function useDrawing({ homes, isOpen, say }: DrawingOptions): DrawingControl | null {
  const [tool, setTool] = useState<DrawTool | null>(null);
  const [kind, setKind] = useState<RoomKind>("living");
  const [chosen, setChosen] = useState<Chosen | null>(null);
  const { home, mode } = homes;
  const { sheet, starter } = useSheet(home, kind, isOpen && mode === "plan");
  if (!sheet) {
    return null;
  }

  const { floor, sketch, isEmpty } = sheet;
  const room = chosen?.storey === floor && chosen.room < sketch.rooms.length ? chosen.room : null;
  const choose = (next: number | null): void => setChosen(next === null ? null : { storey: floor, room: next });
  const perform = performerFor(homes, say);

  const draw = (draft: Draft): void => {
    const isDone = perform(editForDraft(sheet, draft), DONE[draft.kind], REFUSED[draft.kind]);
    if (isDone && draft.kind !== "opening" && draft.kind !== "close") {
      choose(draft.kind === "room" ? sketch.rooms.length : draft.room);
    }
  };

  const board = {
    sketch,
    isEmpty,
    traced: sheet.traced,
    tool: isEmpty ? "room" : (tool ?? "choose"),
    chosen: room,
    onChoose: choose,
    onDraw: draw,
  };
  return {
    ...sheet,
    board,
    home,
    tool: board.tool,
    chosen: room,
    changeTool: setTool,
    changeKind: setKind,
    choose,
    perform,
    ...starter,
    beginWith: (ready) => {
      setTool("choose");
      say(beginWith(homes, ready));
    },
    say,
  };
}

function beginWith({ takeFrom, latest }: Homes, ready: ReadyHome): string {
  const words = `began with a ${ready.name.toLowerCase()}`;
  takeFrom(crypto.randomUUID(), buildReadyHome(ready, latest()), { words, storey: null });
  return `You ${words}`;
}

function performerFor({ edit, changeFloor, latest, isPreview = false }: Homes, say: (text: string) => void): Perform {
  return (next, done, refused) => {
    if (isPreview) {
      say(PREVIEW);
      return false;
    }
    const refusal = edit(next);
    say(refusal ? (refused ?? shortReason(refusal.message)) : done);
    const added = refusal ? null : storeyAddedBy(next);
    if (added !== null) {
      changeFloor(latest().floors.findIndex(({ storey }) => storey === added));
    }
    return refusal === null;
  };
}
