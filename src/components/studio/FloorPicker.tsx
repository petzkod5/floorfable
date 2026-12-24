import type { ReactNode } from "react";

import { storeysToRead } from "./home.ts";
import type { Building, FloorChoice, Home } from "./home.ts";
import type { Progress } from "./use-latest-job.ts";

type FloorPickerProps = {
  building: Building;
  home: Home;
  progress: Progress | null;
  onPick: (choice: FloorChoice) => void;
  onReadAll: (building: Building) => void;
};

const CENTS_PER_FLOOR = 3;

export function FloorPicker({ building, home, progress, onPick, onReadAll }: FloorPickerProps): ReactNode {
  const storeys = storeysToRead(building, home);
  const unread = storeys.filter(({ floor }) => floor === null).length;
  const isJoined = home.id === building.id && home.floors.length === storeys.length;
  return (
    <section>
      <h2>Floors in {building.title}</h2>
      {storeys.length > 1 && !isJoined && (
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
      <ul className="floors">
        {building.floors.map((choice) => (
          <li key={choice.src}>
            <button
              type="button"
              aria-pressed={isOnShow(choice, home)}
              disabled={progress !== null}
              onClick={() => onPick(choice)}
            >
              <img src={choice.src} alt="" />
              <strong>{choice.name}</strong>
              <span>{describeStatus(choice, home, progress)}</span>
            </button>
          </li>
        ))}
      </ul>
      {building.note !== null && <p className="floors-help">{building.note}</p>}
    </section>
  );
}

function describeChoice(storeys: number, unread: number): string {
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
  return home.floors.some(({ src }) => src === choice.floor?.src) ? "In the house" : "Ready";
}

function isOnShow({ floor }: FloorChoice, { floors, shown }: Home): boolean {
  return floor !== null && shown !== null && floors[shown]?.src === floor.src;
}
