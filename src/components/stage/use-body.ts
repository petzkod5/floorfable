import { invalidate, useThree } from "@react-three/fiber";
import { useEffectEvent, useLayoutEffect, useMemo, useRef } from "react";
import type { RefObject } from "react";

import type { House } from "../../lib/house/house.ts";
import type { Level } from "../../lib/house/level.ts";
import { groundsOf, levelOf, walk } from "../../lib/house/walk-house.ts";
import type { Arrival } from "../../lib/plan/entrance.ts";
import { stepAside } from "../../lib/plan/furniture/step-aside.ts";
import type { Spot } from "../../lib/plan/geometry.ts";
import type { Point } from "../../lib/plan/path.ts";
import { findBarriers, findStart, step } from "../../lib/plan/walk.ts";
import type { EntryRef } from "./entry.ts";
import type { LiftRef } from "./lift.ts";
import type { Look } from "./look.ts";
import { redrawShadows } from "./redraw-shadows.ts";
import type { FurnitureState } from "./use-furniture.ts";

type BodyOptions = {
  house: House;
  floor: Level;
  furniture: FurnitureState;
  arrival: Arrival;
  look: RefObject<Look>;
  lift: LiftRef;
  entry: EntryRef;
  onReachFloor: (level: Level) => void;
};
type Body = { at: RefObject<Point>; move: (by: Spot) => void };

const STANDING_STILL: Spot = { x: 0, z: 0 };

export function useBody(options: BodyOptions): Body {
  const { house, floor, arrival, look, lift, entry, onReachFloor } = options;
  const { pieces, models } = options.furniture;
  const isFurnished = models !== null;
  const get = useThree((state) => state.get);
  const at = useRef<Point>({ ...arrival.at, y: 0 });
  const level = useRef(house.ground);
  const grounds = useMemo(() => groundsOf(house, isFurnished ? pieces : []), [house, isFurnished, pieces]);

  function settleOn(next: Level): void {
    level.current = next;
    lift.current.height = -next.base;
    redrawShadows(get().scene);
  }

  const goTo = useEffectEvent((wanted: Level) => {
    if (wanted.base === level.current.base) {
      return;
    }
    const start = wanted.base === 0 ? arrival : findOpenSpot(wanted);
    const spot = start.at;
    at.current = { ...(isFurnished ? besideFurniture(options, wanted, spot) : spot), y: wanted.base };
    look.current = { heading: start.heading, pitch: 0 };
    entry.current.skip = true;
    settleOn(wanted);
  });

  const makeRoom = useEffectEvent(() => {
    at.current = { ...at.current, ...besideFurniture(options, level.current, at.current) };
    invalidate();
  });

  const comeDown = useEffectEvent(() => {
    level.current = house.ground;
    lift.current.height = 0;
  });

  useLayoutEffect(() => goTo(floor), [floor]);
  useLayoutEffect(() => {
    if (isFurnished) {
      makeRoom();
    }
  }, [isFurnished]);
  useLayoutEffect(() => () => comeDown(), []);

  return {
    at,
    move: (by) => {
      at.current = walk(at.current, by, grounds);
      const reached = levelOf(house, at.current.y, level.current);
      if (reached !== level.current) {
        settleOn(reached);
        onReachFloor(reached);
      }
    },
  };
}

function findOpenSpot({ placed }: Level): { at: Spot; heading: number } {
  const barriers = findBarriers(placed);
  const { at, heading } = findStart(placed, barriers);
  return { at: step(at, STANDING_STILL, barriers), heading };
}

function besideFurniture({ house, furniture }: BodyOptions, on: Level, spot: Spot): Spot {
  return stepAside(spot, on.placed, furniture.pieces[house.levels.indexOf(on)] ?? []);
}
