import { useMemo, useRef, useState } from "react";
import type { ReactNode } from "react";

import { doorsToPaint } from "../../../lib/house/doors-to-paint.ts";
import type { House } from "../../../lib/house/house.ts";
import { largestRoom } from "../../../lib/house/level.ts";
import type { Level } from "../../../lib/house/level.ts";
import { paintableRooms } from "../../../lib/plan/paint/paintable-rooms.ts";
import type { PaintableRoom } from "../../../lib/plan/paint/paintable-rooms.ts";
import type { PoseStore } from "../../stage/pose-store.ts";
import { useBorrowedFocus } from "../../use-borrowed-focus.ts";
import { useFocusHeir } from "../../use-focus-heir.ts";
import { usePose } from "../walk/use-pose.ts";
import type { Coloring, PaintInUse } from "./coloring.ts";
import { PaintHeader } from "./PaintHeader.tsx";
import { RoomChoice } from "./RoomChoice.tsx";
import { SurfaceList } from "./SurfaceList.tsx";
import { useEscape } from "./use-escape.ts";

const OPENS_LIST = ".paint-in-hand .opens-list";

export type PaintPlace = {
  level: Level | undefined;
  stairs: House["stairs"];
  walking: boolean;
  poses: PoseStore;
  facing: number;
};
type SurfacePanelProps = { place: PaintPlace; coloring: Coloring };
type Pick = { storey: number; room: number | null };
type OpenPanelProps = {
  place: PaintPlace;
  inUse: PaintInUse;
  pick: Pick | null;
  onPick: (pick: Pick) => void;
};

export function SurfacePanel({ place, coloring: { decorating, say } }: SurfacePanelProps): ReactNode {
  const [pick, setPick] = useState<Pick | null>(null);
  const { coats, editor, choice, onChoice } = decorating;
  if (!editor?.paint || choice?.step !== "surfaces") {
    return null;
  }
  const inUse = { coats, onChoice, say, paint: editor.paint, onPaint: editor.onPaint };
  return <OpenPanel place={place} inUse={inUse} pick={pick} onPick={setPick} />;
}

function OpenPanel({ place, inUse, pick, onPick }: OpenPanelProps): ReactNode {
  const { level, stairs, walking, poses, facing } = place;
  const box = useRef<HTMLDivElement>(null);
  useEscape(() => inUse.onChoice(null));
  useBorrowedFocus(box, true);
  useFocusHeir(box, OPENS_LIST);
  const rooms = useMemo(
    () => (level ? paintableRooms(level.plan, level.storey, facing, doorsToPaint(level, stairs)) : []),
    [level, stairs, facing],
  );
  const here = usePose(poses, ({ room }) => room);
  const room = walking ? findRoom(rooms, here) : (pickedRoom(rooms, level, pick) ?? rooms[0]);
  return (
    <div ref={box} className="panel surface-panel" role="group" aria-label="What to paint" tabIndex={-1}>
      <PaintHeader inUse={inUse} />
      {level && room ? (
        <>
          {!walking && (
            <RoomChoice
              rooms={rooms}
              chosen={room}
              onChoose={({ index }) => onPick({ storey: level.storey, room: index })}
            />
          )}
          <SurfaceList key={room.index} room={room} plan={level.plan} inUse={inUse} />
        </>
      ) : (
        <p>
          {level ? "Walk into a room to see what you can paint." : "Pick a floor first, with Page Up and Page Down."}
        </p>
      )}
    </div>
  );
}

function pickedRoom(rooms: PaintableRoom[], level: Level | undefined, pick: Pick | null): PaintableRoom | undefined {
  const isOnFloor = pick !== null && pick.storey === level?.storey;
  return level && findRoom(rooms, isOnFloor ? pick.room : largestRoom(level));
}

function findRoom(rooms: PaintableRoom[], wanted: number | null): PaintableRoom | undefined {
  return rooms.find(({ index }) => index === wanted);
}
