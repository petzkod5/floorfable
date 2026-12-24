import type { ReactNode, RefObject } from "react";

import type { Level } from "../../lib/house/level.ts";
import type { Coat } from "../../lib/plan/paint/coats.ts";
import type { Units } from "../../lib/plan/units.ts";
import type { Destination } from "./destination.ts";
import { ActionPicker } from "./edit/ActionPicker.tsx";
import type { Editing } from "./edit/editing.ts";
import type { EntryRef } from "./entry.ts";
import { RoomLabels } from "./RoomLabels.tsx";
import { TouchPad } from "./TouchPad.tsx";
import type { HeldActions } from "./walk-actions.ts";

type StageOverlayProps = {
  shown: Level | null;
  units: Units;
  walking: boolean;
  held: HeldActions;
  entry: EntryRef;
  labels: RefObject<HTMLDivElement | null>;
  coats: Coat[];
  editing: Editing | null;
  floor: number | null;
  onGoToRoom: ((destination: Destination) => void) | undefined;
};

export function StageOverlay(props: StageOverlayProps): ReactNode {
  const { shown, units, walking, held, entry, labels, coats, editing, floor, onGoToRoom } = props;
  const pickRoom =
    editing || floor === null || !onGoToRoom ? null : (room: number): void => onGoToRoom({ floor, room });
  return (
    <>
      {walking && <TouchPad held={held} entry={entry} />}
      {!walking && shown && <RoomLabels ref={labels} rooms={shown.plan.rooms} units={units} onPick={pickRoom} />}
      {editing && <ActionPicker coats={coats} editing={editing} walking={walking} />}
    </>
  );
}
