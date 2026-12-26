import type { Arrangement } from "../../lib/arrangement.ts";
import { FLOOR_LIMIT, MAX_FLOORS } from "../../lib/fable.ts";
import { itemAt } from "../../lib/item-at.ts";
import { AppError } from "../app-error.ts";
import { readFloor } from "./floor-reading.ts";
import type { Reader } from "./floor-reading.ts";
import { hasRoomForFloor, joinFloors, rememberFloors, shownFloor, storeysToRead, withFloor } from "./home.ts";
import type { Building, FloorChoice, Home, HomeFloor } from "./home.ts";
import { useFloorAdder } from "./use-floor-adder.ts";
import type { FloorAdderOptions } from "./use-floor-adder.ts";
import type { LatestJob } from "./use-latest-job.ts";

type FloorReaderOptions = FloorAdderOptions & { job: LatestJob };
type FloorReader = {
  pick: (choice: FloorChoice) => void;
  readAll: (building: Building) => void;
  readAgain: (picture: Blob) => void;
};

export const PATIENCE = "A detailed plan can take a few minutes.";

export function useFloorReader({ job, ...options }: FloorReaderOptions): FloorReader {
  const { home, latest, building, editFromAbove, setBuilding, createUrl } = options.shownHome;
  const { report, run } = job;
  const { findReader, add } = useFloorAdder(options);

  async function read(choice: FloorChoice, reader: Reader): Promise<HomeFloor> {
    const floor = { ...(await readFloor(choice, reader)), src: createUrl(choice.picture) };
    setBuilding((now) => now && rememberFloors(now, [floor]));
    return floor;
  }

  function pick(choice: FloorChoice): void {
    const { name, picture, floor } = choice;
    if (!building) {
      return;
    }
    void run(async (signal) => {
      requireFloorRoom(hasRoomForFloor(home, building, choice.storey));
      let next = floor;
      if (!next) {
        const reader = await findReader(building.id, signal);
        report({ task: `Reading ${name}`, patience: PATIENCE, pictures: [picture] });
        next = await read(choice, reader);
      }
      const added = next;
      const { floors } = latest();
      setBuilding((now) => now && rememberFloors(now, floors));
      const join = (now: Home): Home => joinFloors(now, building, [added]);
      await add({ words: `added ${name}`, source: building, join }, signal);
    });
  }

  function readAll(whole: Building): void {
    const choices = storeysToRead(whole, home);
    const unread = choices.filter(({ floor }) => floor === null);
    const task = unread.length === 1 ? itemAt(unread, 0).name : `${unread.length} floors`;
    void run(async (signal) => {
      requireFloorRoom(choices.length <= MAX_FLOORS);
      const reader = await findReader(whole.id, signal);
      report({ task: `Reading ${task}`, patience: PATIENCE, pictures: unread.map(({ picture }) => picture) });
      const floors = await Promise.all(choices.map(async (choice) => choice.floor ?? read(choice, reader)));
      const join = (now: Home): Home => ({ ...joinFloors(now, whole, floors), shown: null });
      await add({ words: "built the whole home", source: whole, join }, signal);
    });
  }

  function readAgain(picture: Blob): void {
    const { name, storey } = shownFloor(home);
    void run(async (signal) => {
      const reader = await findReader(home.id, signal);
      report({ task: `Reading ${name}`, patience: PATIENCE, pictures: [picture] });
      const next = await readFloor({ name, storey, picture }, reader, true);
      const src = createUrl(picture);
      editFromAbove({
        words: "read the plan again",
        storey,
        apply: (now) => withFloor(now, { ...next, src, arrangement: arrangementOn(now, storey) }),
      });
    });
  }

  return { pick, readAll, readAgain };
}

function requireFloorRoom(hasRoom: boolean): void {
  if (!hasRoom) {
    throw new AppError(`${FLOOR_LIMIT} Pick up to ${MAX_FLOORS}, one at a time.`);
  }
}

function arrangementOn({ floors }: Home, storey: number): Arrangement | null {
  return floors.find((floor) => floor.storey === storey)?.arrangement ?? null;
}
