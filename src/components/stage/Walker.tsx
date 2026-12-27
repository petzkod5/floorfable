import { invalidate, useFrame, useThree } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import type { ReactNode } from "react";

import type { House } from "../../lib/house/house.ts";
import type { Level } from "../../lib/house/level.ts";
import { planArrival } from "../../lib/plan/entrance.ts";
import type { Arrival } from "../../lib/plan/entrance.ts";
import type { ShownPiece } from "../../lib/plan/furniture/catalog.ts";
import { surroundingsOf } from "../../lib/plan/surroundings.ts";
import type { Surroundings } from "../../lib/plan/surroundings.ts";
import { EYE_HEIGHT } from "../../lib/plan/walk.ts";
import type { Destination } from "./destination.ts";
import type { Mark } from "./edit/use-mark.ts";
import type { EntryRef } from "./entry.ts";
import type { Carrying } from "./hand/carrying.ts";
import { useHandAhead } from "./hand/use-hand-ahead.ts";
import type { LiftRef } from "./lift.ts";
import type { Look } from "./look.ts";
import type { PoseStore } from "./pose-store.ts";
import { useBody } from "./use-body.ts";
import { useFlight } from "./use-flight.ts";
import type { FurnitureState } from "./use-furniture.ts";
import { useLooking } from "./use-looking.ts";
import { useStride } from "./use-stride.ts";
import { useWalkKeys } from "./use-walk-keys.ts";
import type { ViewTurns } from "./view-turns.ts";
import type { HeldActions } from "./walk-actions.ts";

type WalkerProps = {
  house: House;
  floor: Level;
  destination: Destination | null;
  furniture: FurnitureState;
  held: HeldActions;
  entry: EntryRef;
  lift: LiftRef;
  inHand: object | null;
  carrying: Carrying;
  turns: ViewTurns;
  mark: Mark | null;
  poses: PoseStore;
  isInWindow: boolean;
  onReachFloor: (level: Level) => void;
  onLeave: () => void;
};

const BEFORE_OTHERS = -1;
const UNFURNISHED: ShownPiece[] = [];

export function Walker(props: WalkerProps): ReactNode {
  const { house, floor, destination, furniture, carrying, held, entry, lift, isInWindow, onReachFloor, onLeave } =
    props;
  const camera = useThree((state) => state.camera);
  const canvas = useThree((state) => state.gl.domElement);
  const { blocks, arrival } = useWayIn(house, furniture);
  const fly = useFlight({ blocks, arrival, entry, isWanted: !isInWindow });
  const look = useRef<Look>({ heading: arrival.heading, pitch: 0 });
  const { at, move: moveBody } = useBody({
    house,
    floor,
    destination,
    furniture,
    lifted: carrying.lifted,
    arrival,
    look,
    lift,
    entry,
    poses: props.poses,
    canvas,
    mayChangeFloor: !isInWindow,
    onReachFloor,
  });
  const takeStride = useStride(held);

  useWalkKeys(held, entry, onLeave);
  useLooking(canvas, {
    look,
    entry,
    inHand: props.inHand,
    swapped: carrying.arranging?.swapped ?? null,
    turns: props.turns,
    mark: props.mark,
    mayHoldMouse: !isInWindow,
  });
  useHandAhead(carrying, { floor, at, look, entry });

  useFrame((_, delta) => {
    if (fly(delta)) {
      return;
    }
    const { move, turn, isMoving } = takeStride(look.current.heading, delta);
    if (isMoving) {
      invalidate();
    }
    look.current.heading += turn;
    if (move.x !== 0 || move.z !== 0) {
      moveBody(move);
    }
    camera.position.set(at.current.x, at.current.y + EYE_HEIGHT + lift.current.height, at.current.z);
    camera.rotation.set(look.current.pitch, look.current.heading, 0, "YXZ");
  }, BEFORE_OTHERS);

  return null;
}

function useWayIn(house: House, furniture: FurnitureState): Pick<Surroundings, "blocks"> & { arrival: Arrival } {
  const { placed } = house.ground;
  const pieces = furniture.pieces[house.levels.indexOf(house.ground)] ?? UNFURNISHED;
  const surroundings = useMemo(() => surroundingsOf(placed, pieces), [placed, pieces]);
  const arrival = useMemo(() => planArrival(surroundings), [surroundings]);
  return { blocks: surroundings.blocks, arrival };
}
