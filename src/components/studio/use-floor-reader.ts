import { FLOOR_LIMIT, MAX_FLOORS } from "../../lib/fable.ts";
import { itemAt } from "../../lib/item-at.ts";
import type { Picture } from "../../lib/picture.ts";
import { AppError } from "../app-error.ts";
import {
  hasRoomForFloor,
  isDrawnIn,
  joinFloors,
  rememberFloors,
  rememberReading,
  shownFloor,
  storeysToRead,
} from "./home.ts";
import type { Building, FloorChoice, Home, HomeFloor } from "./home.ts";
import { putReadingIn } from "./late-answers.ts";
import { WHILE_READING } from "./patience.ts";
import { readFloors } from "./readings/read-floors.ts";
import type { FloorReader as Reader } from "./readings/read-floors.ts";
import { useFloorAdder } from "./use-floor-adder.ts";
import type { FloorAdderOptions } from "./use-floor-adder.ts";

type FloorReader = {
  pick: (choice: FloorChoice) => void;
  readAll: (building: Building) => void;
  readAgain: (picture: Picture) => void;
};

export function useFloorReader(options: FloorAdderOptions): FloorReader {
  const { home, latest, building, edit, setBuilding } = options.shownHome;
  const { report, run } = options.job;
  const { findReader, add } = useFloorAdder(options);

  async function read({ title, roof }: Building, choices: FloorChoice[], reader: Reader): Promise<HomeFloor[]> {
    const remember = (floor: HomeFloor, index: number): void =>
      setBuilding((now) => now && rememberReading(now, itemAt(choices, index).picture, floor));
    return choices.length === 0 ? [] : readFloors({ title, roof, floors: choices }, reader, remember);
  }

  function pick(choice: FloorChoice): void {
    const { name, picture, floor } = choice;
    if (!building) {
      return;
    }
    void run(async (signal) => {
      requireFloorRoom(hasRoomForFloor(home, building, choice.storey));
      if (!floor) {
        report({ task: `Reading ${name}`, patience: WHILE_READING, pictures: [picture] });
      }
      const added = floor ?? itemAt(await read(building, [choice], await findReader(building.id, signal)), 0);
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
      report({ task: `Reading ${task}`, patience: WHILE_READING, pictures: unread.map(({ picture }) => picture) });
      const reader = await findReader(whole.id, signal);
      const added = await read(whole, unread, reader);
      const floors = choices.map((choice) => choice.floor ?? itemAt(added, unread.indexOf(choice)));
      const join = (now: Home): Home => ({ ...joinFloors(now, whole, floors), shown: null });
      await add({ words: "built the whole home", source: whole, join }, signal);
    });
  }

  function readAgain(picture: Picture): void {
    const { name, storey } = shownFloor(home);
    void run(async (signal) => {
      report({ task: `Reading ${name}`, patience: WHILE_READING, pictures: [] });
      const reader = await findReader(home.id, signal);
      const again = { ...home, floors: [{ name, storey, picture }], again: true };
      const floor = itemAt(await readFloors(again, reader), 0);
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
