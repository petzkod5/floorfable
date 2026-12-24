import type { Arrangement } from "../../lib/arrangement.ts";
import { itemAt } from "../../lib/item-at.ts";
import { buildPlan } from "../../lib/plan/build.ts";
import { requestReading } from "./api.ts";
import { joinFloors, rememberFloor, shownFloor, storeysToRead, withFloor } from "./home.ts";
import type { Building, FloorChoice, Home, HomeFloor } from "./home.ts";
import type { LatestJob } from "./use-latest-job.ts";
import type { ShownHome } from "./use-shown-home.ts";

type Reading = Pick<FloorChoice, "name" | "storey" | "picture"> & { again: boolean; signal: AbortSignal };
type FloorReader = {
  read: (reading: Reading) => Promise<HomeFloor>;
  pick: (choice: FloorChoice) => void;
  readAll: (building: Building) => void;
  readAgain: (picture: Blob) => void;
};

export const PATIENCE = "A detailed plan can take a few minutes.";

export function useFloorReader(
  { home, building, editFromAbove, setBuilding, createUrl }: ShownHome,
  job: LatestJob,
): FloorReader {
  const { report, clearProblem, run } = job;

  async function read(reading: Reading): Promise<HomeFloor> {
    const floor = { ...(await requestFloor(reading)), src: createUrl(reading.picture) };
    setBuilding((now) => now && rememberFloor(now, floor));
    return floor;
  }

  function pick(choice: FloorChoice): void {
    const { name, picture, floor } = choice;
    const words = `added ${name}`;
    if (!building) {
      return;
    }
    if (floor) {
      clearProblem();
      editFromAbove({ words, storey: null, apply: (now) => joinFloors(now, building, [floor]) });
      return;
    }
    void run(async (signal) => {
      report({ task: `Reading ${name}`, patience: PATIENCE, pictures: [picture] });
      const next = await read({ ...choice, again: false, signal });
      editFromAbove({ words, storey: null, apply: (now) => joinFloors(now, building, [next]) });
    });
  }

  function readAll(whole: Building): void {
    const choices = storeysToRead(whole, home);
    const unread = choices.filter(({ floor }) => floor === null);
    const task = unread.length === 1 ? itemAt(unread, 0).name : `${unread.length} floors`;
    void run(async (signal) => {
      report({ task: `Reading ${task}`, patience: PATIENCE, pictures: unread.map(({ picture }) => picture) });
      const floors = await Promise.all(
        choices.map(async (choice) => choice.floor ?? read({ ...choice, again: false, signal })),
      );
      editFromAbove({
        words: "built the whole home",
        storey: null,
        apply: (now) => ({ ...joinFloors(now, whole, floors), shown: null }),
      });
    });
  }

  function readAgain(picture: Blob): void {
    const { name, storey } = shownFloor(home);
    void run(async (signal) => {
      report({ task: `Reading ${name}`, patience: PATIENCE, pictures: [picture] });
      const next = await read({ name, storey, picture, again: true, signal });
      editFromAbove({
        words: "read the plan again",
        storey,
        apply: (now) => withFloor(now, { ...next, arrangement: arrangementOn(now, storey) }),
      });
    });
  }

  return { read, pick, readAll, readAgain };
}

function arrangementOn({ floors }: Home, storey: number): Arrangement | null {
  return floors.find((floor) => floor.storey === storey)?.arrangement ?? null;
}

async function requestFloor({ name, storey, picture, again, signal }: Reading): Promise<Omit<HomeFloor, "src">> {
  const { plan: raw, image } = await requestReading(picture, again, signal);
  const plan = buildPlan(raw);
  signal.throwIfAborted();
  return { name, storey, ...image, raw, plan, arrangement: null, uploadedPicture: picture };
}
