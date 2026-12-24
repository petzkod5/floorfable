import type { ReactNode, RefObject } from "react";

import type { Plan } from "../../lib/plan/model.ts";
import type { Coat } from "../../lib/plan/paint/coats.ts";
import type { Units } from "../../lib/plan/units.ts";
import type { StageDirection } from "./direction.ts";
import { ActionPicker } from "./edit/ActionPicker.tsx";
import type { Editing } from "./edit/editing.ts";
import type { EntryRef } from "./entry.ts";
import { RoomLabels } from "./RoomLabels.tsx";
import { TouchPad } from "./TouchPad.tsx";
import type { HeldActions } from "./walk-actions.ts";

type StageOverlayProps = {
  plan: Plan;
  units: Units;
  walking: boolean;
  held: HeldActions;
  entry: EntryRef;
  labels: RefObject<HTMLDivElement | null>;
  coats: Coat[];
  editing: Editing | null;
  direction: StageDirection | undefined;
};

export function StageOverlay(props: StageOverlayProps): ReactNode {
  const { plan, units, walking, held, entry, labels, coats, editing, direction } = props;
  return (
    <>
      {walking ? (
        <TouchPad held={held} entry={entry} />
      ) : (
        <RoomLabels ref={labels} rooms={plan.rooms} units={units} onPick={direction?.onPickRoom} />
      )}
      {editing && <ActionPicker coats={coats} editing={editing} walking={walking} />}
    </>
  );
}
