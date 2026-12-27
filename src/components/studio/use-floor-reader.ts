import { FLOOR_LIMIT, MAX_FLOORS } from "../../lib/fable.ts";
import { itemAt } from "../../lib/item-at.ts";
import { AppError } from "../app-error.ts";
import { hasRoomForFloor, joinFloors, noteTasks, rememberFloors, rememberReading, storeysToRead } from "./home.ts";
import type { Building, FloorChoice, Home } from "./home.ts";
import { WHILE_READING } from "./patience.ts";
import { readFloors } from "./readings/read-floors.ts";
import type { ReadFloors } from "./readings/read-floors.ts";
import { useFloorAdder } from "./use-floor-adder.ts";
import type { FloorAdderOptions } from "./use-floor-adder.ts";

type FloorReader = {
  pick: (choice: FloorChoice) => void;
  readAll: (building: Building) => void;
};

export function useFloorReader(options: FloorAdderOptions): FloorReader {
  const { home, latest, building, setBuilding } = options.shownHome;
  const { report, run } = options.job;
  const { findReader, add, tellMissing } = useFloorAdder(options);

  async function read(source: Building, choices: FloorChoice[], signal: AbortSignal): Promise<ReadFloors> {
    if (choices.length === 0) {
      return { floors: [], missing: null };
    }
    const { title, roof } = source;
    const id = crypto.randomUUID();
    const pictures = choices.map(({ picture }) => picture);
    const task = choices.length === 1 ? itemAt(choices, 0).name : `${choices.length} floors`;
    report({ task: `Reading ${task}`, patience: WHILE_READING, pictures, reading: id });
    const reader = await findReader(source, signal);
    setBuilding((now) => now && noteTasks(now, id, pictures));
    return readFloors({ id, title, roof, floors: choices }, reader, (floor, index) =>
      setBuilding((now) => now && rememberReading(now, itemAt(pictures, index), floor)),
    );
  }

  function pick(choice: FloorChoice): void {
    const { name, floor } = choice;
    if (!building) {
      return;
    }
    void run(async (signal) => {
      requireFloorRoom(hasRoomForFloor(home, building, choice.storey));
      const result = floor ? { floors: [floor], missing: null } : await read(building, [choice], signal);
      const added = itemAt(result.floors, 0);
      if (added) {
        const { floors } = latest();
        setBuilding((now) => now && rememberFloors(now, floors));
        const join = (now: Home): Home => joinFloors(now, building, [added]);
        await add({ words: `added ${name}`, source: building, join }, signal);
      }
      await tellMissing(result.missing);
    });
  }

  function readAll(whole: Building): void {
    const choices = storeysToRead(whole, home);
    const unread = choices.filter(({ floor }) => floor === null);
    void run(async (signal) => {
      requireFloorRoom(choices.length <= MAX_FLOORS);
      const { floors: added, missing } = await read(whole, unread, signal);
      const floors = choices.flatMap((choice) => choice.floor ?? added[unread.indexOf(choice)] ?? []);
      if (missing === null || added.some((floor) => floor !== null)) {
        const join = (now: Home): Home => ({ ...joinFloors(now, whole, floors), shown: null });
        await add({ words: "built the whole home", source: whole, join }, signal);
      }
      await tellMissing(missing);
    });
  }

  return { pick, readAll };
}

function requireFloorRoom(hasRoom: boolean): void {
  if (!hasRoom) {
    throw new AppError(`${FLOOR_LIMIT} Pick up to ${MAX_FLOORS}, one at a time.`);
  }
}
