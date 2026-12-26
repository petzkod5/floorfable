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
import type { Spot } from "../../lib/plan/geometry.ts";
import type { Point } from "../../lib/plan/path.ts";
import { findBarriers, findStart, step } from "../../lib/plan/walk.ts";
import type { Destination } from "./destination.ts";
import type { EntryRef } from "./entry.ts";
import { fadeIn } from "./fade-in.ts";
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
  furniture: FurnitureState;
  arrival: Arrival;
  look: RefObject<Look>;
  lift: LiftRef;
  entry: EntryRef;
  poses: PoseStore | undefined;
  canvas: HTMLCanvasElement;
  mayChangeFloor: boolean;
  onReachFloor: (level: Level) => void;
};
type Body = { at: RefObject<Point>; move: (by: Spot) => void };

const STANDING_STILL: Spot = { x: 0, z: 0 };

export function useBody(options: BodyOptions): Body {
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

  const makeRoom = useEffectEvent(() => {
    const here = at.current;
    const isKept = here === takenUp.current && here === standNear(level.current, here);
    at.current = isKept ? here : { ...here, ...besideFurniture(options, level.current, here) };
    invalidate();
  });

  useLayoutEffect(() => goTo(floor), [floor]);
  useLayoutEffect(() => {
    if (destination) {
      goToRoom(destination);
    }
  }, [destination]);
  useLayoutEffect(() => {
    if (isFurnished) {
      makeRoom();
    }
  }, [isFurnished]);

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

function stayOn(wanted: Level, before: Level, at: Point): Point {
  return wanted.storey === before.storey ? carryPoint(at, before, wanted) : at;
}

function useGrounds(house: House, { pieces, models }: FurnitureState): { grounds: Grounds; isFurnished: boolean } {
  const isFurnished = models !== null;
  const grounds = useMemo(() => groundsOf(house, isFurnished ? pieces : []), [house, isFurnished, pieces]);
  return { grounds, isFurnished };
}

function findOpenSpot({ placed }: Level): Standpoint {
  const barriers = findBarriers(placed);
  const { at, heading } = findStart(placed, barriers);
  return { at: step(at, STANDING_STILL, barriers), heading };
}

function besideFurniture({ house, furniture }: BodyOptions, on: Level, spot: Spot): Spot {
  return stepAside(spot, on.placed, furniture.pieces[house.levels.indexOf(on)] ?? []);
}
