import { FLOOR_LIMIT, MAX_FLOORS } from "../../lib/fable.ts";
import { itemAt } from "../../lib/item-at.ts";
import { AppError } from "../app-error.ts";
import { readFloor } from "./floor-reading.ts";
import type { Reader } from "./floor-reading.ts";
import { hasRoomForFloor, isDrawnIn, joinFloors, rememberFloors, shownFloor, storeysToRead } from "./home.ts";
import type { Building, FloorChoice, Home, HomeFloor } from "./home.ts";
import { putReadingIn } from "./late-answers.ts";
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
  const { home, latest, building, edit, setBuilding, createUrl } = options.shownHome;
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
        report({ task: `Reading ${name}`, patience: PATIENCE, pictures: [picture] });
        const reader = await findReader(building.id, signal);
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
      report({ task: `Reading ${task}`, patience: PATIENCE, pictures: unread.map(({ picture }) => picture) });
      const reader = await findReader(whole.id, signal);
      const floors = await Promise.all(choices.map(async (choice) => choice.floor ?? read(choice, reader)));
      const join = (now: Home): Home => ({ ...joinFloors(now, whole, floors), shown: null });
      await add({ words: "built the whole home", source: whole, join }, signal);
    });
  }

  function readAgain(picture: Blob): void {
    const { name, storey } = shownFloor(home);
    void run(async (signal) => {
      report({ task: `Reading ${name}`, patience: PATIENCE, pictures: [picture] });
      const reader = await findReader(home.id, signal);
      const reading = await readFloor({ name, storey, picture }, reader, true);
      const floor = { ...reading, src: createUrl(picture) };
      if (!latest().floors.some((one) => isDrawnIn(one, picture))) {
        setBuilding((now) => now && rememberFloors(now, [floor]));
        throw new AppError(
          `${name} isn't in the home any more, so its new reading wasn't put in. You can still add it under Choose floors.`,
        );
      }
      edit({ words: "read the plan again", storey, apply: (now) => putReadingIn(now, picture, floor) });
    });
  }

  return { pick, readAll, readAgain };
}

function requireFloorRoom(hasRoom: boolean): void {
  if (!hasRoom) {
    throw new AppError(`${FLOOR_LIMIT} Pick up to ${MAX_FLOORS}, one at a time.`);
  }
}
