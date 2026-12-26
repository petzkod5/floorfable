import { useId } from "react";
import type { ReactNode } from "react";

import { FLOOR_LIMIT, MAX_FLOORS } from "../../lib/fable.ts";
import { floorsToAdd, hasRoomForFloor, isDrawnIn, storeysToRead } from "./home.ts";
import type { Building, FloorChoice, Home } from "./home.ts";
import type { Progress } from "./use-latest-job.ts";

type FloorPickerProps = {
  building: Building;
  home: Home;
  progress: Progress | null;
  onPick: (choice: FloorChoice) => void;
  onReadAll: (building: Building) => void;
};

const CENTS_PER_FLOOR = 5;

export function FloorPicker({ building, home, progress, onPick, onReadAll }: FloorPickerProps): ReactNode {
  const storeys = storeysToRead(building, home);
  const unread = storeys.filter(({ floor }) => floor === null).length;
  const isJoined = home.id === building.id && home.floors.length === storeys.length;
  const warning = useId();
  const isLastChance = storeys.length > 1 && isAnyLeftOut(floorsToAdd(building, home), progress);
  return (
    <>
      {storeys.length > 1 && storeys.length <= MAX_FLOORS && !isJoined && (
        <button
          type="button"
          className="primary whole-home"
          disabled={progress !== null}
          onClick={() => onReadAll(building)}
        >
          Build the whole home
        </button>
      )}
      <p className="floors-help">{describeChoice(storeys.length, unread)}</p>
      {isLastChance && (
        <p id={warning} className="floors-warning">
          Add every floor you want before you leave this page or open something else: you can&apos;t add more later.
        </p>
      )}
      <div role="group" aria-label="Floors" aria-describedby={isLastChance ? warning : undefined}>
        <ul className="floors">
          {building.floors.map((choice) => (
            <li key={choice.src}>
              <button
                type="button"
                aria-pressed={isOnShow(choice, home)}
                disabled={progress !== null || !hasRoomForFloor(home, building, choice.storey)}
                onClick={() => onPick(choice)}
              >
                <img src={choice.src} alt="" />
                <strong>{choice.name}</strong>
                <span>
                  {hasRoomForFloor(home, building, choice.storey) ? describeStatus(choice, home, progress) : "No room"}
                </span>
              </button>
            </li>
          ))}
        </ul>
      </div>
      {building.note !== null && <p className="floors-help">{building.note}</p>}
    </>
  );
}

function isAnyLeftOut(missing: FloorChoice[], progress: Progress | null): boolean {
  return missing.some(({ picture }) => progress?.pictures.includes(picture) !== true);
}

function describeChoice(storeys: number, unread: number): string {
  if (storeys > MAX_FLOORS) {
    return `${FLOOR_LIMIT} This document has ${storeys}, so pick up to ${MAX_FLOORS}, one at a time. Each new one costs about ${CENTS_PER_FLOOR} cents to read.`;
  }
  if (unread === 0) {
    return "Pick a floor to see it.";
  }
  if (storeys === 1) {
    return `Pick a floor to build it in 3D. Each new one costs about ${CENTS_PER_FLOOR} cents to read.`;
  }
  return `Building it all costs about ${unread * CENTS_PER_FLOOR} cents. You can also pick one floor at a time; floors you've read are joined into one house.`;
}

function describeStatus(choice: FloorChoice, home: Home, progress: Progress | null): string {
  if (progress?.pictures.includes(choice.picture) === true && choice.floor === null) {
    return "Reading";
  }
  if (isOnShow(choice, home)) {
    return "On show";
  }
  if (choice.floor === null) {
    return "Not read";
  }
  return home.floors.some((floor) => isDrawnIn(floor, choice.picture)) ? "In the house" : "Ready";
}

function isOnShow({ picture }: FloorChoice, { floors, shown }: Home): boolean {
  const floor = shown === null ? undefined : floors[shown];
  return floor !== undefined && isDrawnIn(floor, picture);
}
