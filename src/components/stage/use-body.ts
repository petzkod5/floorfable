import { invalidate } from "@react-three/fiber";
import { useEffectEvent, useLayoutEffect, useMemo, useRef } from "react";
import type { RefObject } from "react";

import { carryPoint } from "../../lib/house/carry-place.ts";
import type { House } from "../../lib/house/house.ts";
import type { Level } from "../../lib/house/level.ts";
import { placeInRoom } from "../../lib/house/place-in-room.ts";
import type { Standpoint } from "../../lib/house/place-in-room.ts";
import { stayOrStepAside } from "../../lib/house/stay-or-step-aside.ts";
import { groundsOf, levelOf, walk } from "../../lib/house/walk-house.ts";
import type { Grounds } from "../../lib/house/walk-house.ts";
import type { Arrival } from "../../lib/plan/entrance.ts";
import { stepAside } from "../../lib/plan/furniture/step-aside.ts";
import { isInTheWayOf } from "../../lib/plan/furniture/way-blocked.ts";
import type { Spot } from "../../lib/plan/geometry.ts";
import type { Point } from "../../lib/plan/path.ts";
import { findBarriers, findStart, step } from "../../lib/plan/walk.ts";
import type { Destination } from "./destination.ts";
import type { EntryRef } from "./entry.ts";
import { fadeIn } from "./fade-in.ts";
import type { Lifted } from "./hand/carrying.ts";
import type { LiftRef } from "./lift.ts";
import type { Look } from "./look.ts";
import type { PoseStore } from "./pose-store.ts";
import type { FurnitureState } from "./use-furniture.ts";
import { useLevel } from "./use-level.ts";
import { useSharedPose } from "./use-shared-pose.ts";

type BodyOptions = {
  house: House;
  floor: Level;
  destination: Destination | null;
  furniture: Standable;
  lifted: Lifted | null;
  arrival: Arrival;
  look: RefObject<Look>;
  lift: LiftRef;
  entry: EntryRef;
  poses: PoseStore;
  canvas: HTMLCanvasElement;
  mayChangeFloor: boolean;
  onReachFloor: (level: Level) => void;
};
type Standable = Pick<FurnitureState, "pieces" | "models">;
type Body = { at: RefObject<Point>; move: (by: Spot) => void };

const STANDING_STILL: Spot = { x: 0, z: 0 };

export function useBody({ lifted, ...given }: BodyOptions): Body {
  const options = { ...given, furniture: useStanding(given.furniture, lifted) };
  const { house, floor, destination, arrival, look, entry } = options;
  const { grounds, isFurnished } = useGrounds(house, options.furniture);
  const at = useRef<Point>({ ...arrival.at, y: 0 });
  const { level, settleOn, reach } = useLevel(options);
  const standNear = (on: Level, spot: Point): Point => stayOrStepAside(grounds, on, spot);

  function land(on: Level, { at: spot, heading }: Standpoint): void {
    at.current = { ...spot, y: on.base };
    look.current = { heading, pitch: 0 };
    entry.current.skip = true;
    settleOn(on);
    invalidate();
  }

  const goTo = useEffectEvent((wanted: Level) => {
    if (wanted.base === level.current.base) {
      at.current = wanted === level.current ? at.current : standNear(wanted, stayOn(wanted, level.current, at.current));
      level.current = wanted;
      return;
    }
    const { at: spot, heading } = wanted.base === 0 ? arrival : findOpenSpot(wanted);
    land(wanted, { at: isFurnished ? besideFurniture(options, wanted, spot) : spot, heading });
  });

  const goToRoom = useEffectEvent((wanted: Destination) => {
    const on = house.levels[wanted.floor];
    const room = on?.placed.rooms[wanted.room];
    const place = on && room && placeInRoom(groundsOf(house, options.furniture.pieces), on, room);
    if (place) {
      land(on, place);
      fadeIn(options.canvas);
    }
  });

  const takenUp = useSharedPose(options.poses, { house, at, look, level, entry, onMoveTo: reach, standNear });

  useLayoutEffect(() => goTo(floor), [floor]);
  useLayoutEffect(() => {
    if (destination) {
      goToRoom(destination);
    }
  }, [destination]);
  useRoomToStand({ ...options, isFurnished, lifted }, { at, level, takenUp, standNear });

  return {
    at,
    move: (by) => {
      at.current = walk(at.current, by, grounds, options.mayChangeFloor ? undefined : level.current);
      const reached = levelOf(house, at.current.y, level.current);
      if (reached !== level.current) {
        reach(reached);
      }
    },
  };
}

type Furnished = Pick<BodyOptions, "house" | "furniture" | "lifted"> & { isFurnished: boolean };
type Standing = {
  at: RefObject<Point>;
  level: RefObject<Level>;
  takenUp: RefObject<Point | null>;
  standNear: (on: Level, spot: Point) => Point;
};

function useRoomToStand(furnished: Furnished, { at, level, takenUp, standNear }: Standing): void {
  const { house, furniture, lifted, isFurnished } = furnished;

  const makeRoom = useEffectEvent(() => {
    const here = at.current;
    const isKept = here === takenUp.current && here === standNear(level.current, here);
    at.current = isKept ? here : { ...here, ...besideFurniture(furnished, level.current, here) };
    invalidate();
  });

  const stepOut = useEffectEvent(() => {
    const pieces = furniture.pieces[house.levels.indexOf(level.current)] ?? [];
    if (isFurnished && pieces.some((piece) => isInTheWayOf(at.current, piece))) {
      makeRoom();
    }
  });

  useLayoutEffect(() => {
    if (isFurnished) {
      makeRoom();
    }
  }, [isFurnished]);
  useLayoutEffect(() => {
    if (!lifted) {
      stepOut();
    }
  }, [lifted]);
}

function stayOn(wanted: Level, before: Level, at: Point): Point {
  return wanted.storey === before.storey ? carryPoint(at, before, wanted) : at;
}

function useStanding({ pieces, models }: Standable, lifted: Lifted | null): Standable {
  const standing = useMemo(() => {
    const isStanding = (floor: number, index: number): boolean => floor !== lifted?.floor || index !== lifted.index;
    return lifted ? pieces.map((onFloor, floor) => onFloor.filter((_, index) => isStanding(floor, index))) : pieces;
  }, [pieces, lifted]);
  return { pieces: standing, models };
}

function useGrounds(house: House, { pieces, models }: Standable): { grounds: Grounds; isFurnished: boolean } {
  const isFurnished = models !== null;
  const grounds = useMemo(() => groundsOf(house, isFurnished ? pieces : []), [house, isFurnished, pieces]);
  return { grounds, isFurnished };
}

function findOpenSpot({ placed }: Level): Standpoint {
  const barriers = findBarriers(placed);
  const { at, heading } = findStart(placed, barriers);
  return { at: step(at, STANDING_STILL, barriers), heading };
}

function besideFurniture({ house, furniture }: Pick<BodyOptions, "house" | "furniture">, on: Level, spot: Spot): Spot {
  return stepAside(spot, on.placed, furniture.pieces[house.levels.indexOf(on)] ?? []);
}
