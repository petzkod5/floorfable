import { useEffect, useEffectEvent, useState } from "react";

import { shortReason } from "../../../lib/draw/short-reason.ts";
import type { Sketch } from "../../../lib/draw/sketch.ts";
import { lengthOf, spotAlong } from "../../../lib/draw/spans.ts";
import { FEWEST_CORNERS, findPathFault, isBackAtStart, snapCorner } from "../../../lib/draw/trace-outline.ts";
import { itemAt } from "../../../lib/item-at.ts";
import { distance } from "../../../lib/plan/geometry.ts";
import type { Spot } from "../../../lib/plan/geometry.ts";
import { formatExactLength, parseLength } from "../../../lib/plan/units.ts";
import type { Units } from "../../../lib/plan/units.ts";
import { isTyping } from "../../keys.ts";
import { snappingFor } from "./draft-wall.ts";
import { isOutlineTool } from "./drawing.ts";
import type { NewRoomDraft, Sketching } from "./drawing.ts";
import { typeKey } from "./use-typed-length.ts";

type OutlineOptions = { drawing: Sketching; units: Units; reach: number };
type Begun = { sketch: Sketch; corners: Spot[]; pointer: Pointer; typed: string };
export type Pointer = { at: Spot; isFree: boolean };
export type OutlineControl = {
  isBegun: boolean;
  draft: NewRoomDraft | null;
  typed: string;
  point: (pointer: Pointer) => void;
  place: (pointer: Pointer) => void;
  drop: () => void;
};

const SAME_CORNER = 0.02;
const SAME_PLACE = "There's already a corner there. Click the next one";
const TOO_FEW = "at least three corners. Click the next one";
const NO_ROOMS = { rooms: [] };

export function useOutline(options: OutlineOptions): OutlineControl {
  const { drawing, units } = options;
  const { sketch, tool, onSay } = drawing;
  const [begun, setBegun] = useState<Begun | null>(null);
  const isStillWanted = begun !== null && isOutlineTool(tool) && begun.sketch === sketch;
  if (begun && !isStillWanted) {
    setBegun(null);
  }

  const isArea = tool === "area";

  function close({ corners }: Begun): void {
    const draft = { kind: "room" as const, corners };
    const { refusal } = drawing.build(draft);
    if (corners.length < FEWEST_CORNERS || refusal !== null) {
      onSay(
        corners.length < FEWEST_CORNERS || refusal === null
          ? `${isArea ? "An area" : "A room"} needs ${TOO_FEW}`
          : shortReason(refusal),
      );
      return;
    }
    setBegun(null);
    drawing.onDraw(draft);
  }

  function place(pointer: Pointer): void {
    const now = { sketch, corners: [], typed: "", ...begun, pointer };
    const draft = draftOf(now, options);
    if (draft.isOpen !== true) {
      close(now);
      return;
    }
    const isSame = draft.corners.length === now.corners.length;
    const fault = isSame ? SAME_PLACE : findPathFault(isArea ? NO_ROOMS : sketch, draft.corners);
    if (fault === null) {
      setBegun({ ...now, corners: draft.corners, typed: "" });
      onSay(describeCorner(draft.corners, units));
    } else {
      onSay(fault);
    }
  }

  useOutlineKeys(isStillWanted ? begun : null, { change: setBegun, place, close });

  return {
    isBegun: isStillWanted,
    draft: isStillWanted ? draftOf(begun, options) : null,
    typed: isStillWanted ? begun.typed : "",
    point: (pointer) => setBegun((now) => now && { ...now, pointer }),
    place,
    drop: () => setBegun(null),
  };
}

function draftOf({ sketch, corners, pointer, typed }: Begun, { units, reach }: OutlineOptions): NewRoomDraft {
  const { at, isFree } = pointer;
  if (typed === "" && isBackAtStart(at, corners, reach)) {
    return { kind: "room", corners };
  }
  const next = snapCorner(at, corners, snappingFor(sketch, { isFree, units, reach }));
  const last = corners.at(-1);
  const meters = parseLength(typed, units);
  if (last && distance(last, next) < SAME_CORNER) {
    return { kind: "room", corners, isOpen: true };
  }
  const typedNext = last && meters !== null ? spotAlong({ start: last, end: next }, meters) : next;
  return { kind: "room", corners: [...corners, typedNext], isOpen: true };
}

function describeCorner(corners: Spot[], units: Units): string {
  if (corners.length === 1) {
    return "First corner. Click the next one";
  }
  const side = { start: itemAt(corners, -2), end: itemAt(corners, -1) };
  return `Corner ${corners.length}, after ${formatExactLength(lengthOf(side), units)}`;
}

function takeLastBack(begun: Begun): Begun | null {
  const corners = begun.corners.slice(0, -1);
  return corners.length === 0 ? null : { ...begun, corners };
}

type Acts = {
  change: (begun: Begun | null) => void;
  place: (pointer: Pointer) => void;
  close: (begun: Begun) => void;
};

function useOutlineKeys(begun: Begun | null, { change, place, close }: Acts): void {
  const press = useEffectEvent((event: KeyboardEvent) => {
    const typed = begun && !isOnPanel(event) ? typeKey(event, begun.typed) : null;
    if (!begun || typed === null) {
      return;
    }
    event.preventDefault();
    event.stopPropagation();
    if (event.key === "Enter") {
      finish(begun);
    } else {
      change(event.key === "Backspace" && begun.typed === "" ? takeLastBack(begun) : { ...begun, typed });
    }
  });

  function finish(now: Begun): void {
    if (now.typed === "") {
      close(now);
    } else {
      place(now.pointer);
    }
  }

  const isBegun = begun !== null;
  useEffect(() => {
    if (!isBegun) {
      return;
    }
    const listener = (event: KeyboardEvent): void => press(event);
    globalThis.addEventListener("keydown", listener, true);
    return () => globalThis.removeEventListener("keydown", listener, true);
  }, [isBegun]);
}

function isOnPanel(event: KeyboardEvent): boolean {
  return (
    isTyping(event) ||
    (event.target instanceof Element && event.target.closest(".draw-tools, .flooring-tools") !== null)
  );
}
