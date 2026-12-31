import type { Fable } from "../../lib/fable.ts";
import type { WaitingHome } from "../../lib/readings.ts";
import { AppError } from "../app-error.ts";
import { requestFable, requestFables, requireRoom } from "../fables/fables-api.ts";
import { addingWaiting } from "./add-waiting.ts";
import { createSampleHome, findFloorDrawnIn, joinFloors, rememberTasks, SAMPLE_TITLE } from "./home.ts";
import type { HomeFloor } from "./home.ts";
import { loadOnceSaved } from "./load-once-saved.ts";
import { WHILE_OPENING } from "./patience.ts";
import { openFloor } from "./readings/open-floor.ts";
import { requestWaitingHomes } from "./readings/readings-api.ts";
import type { Asker } from "./readings/readings-api.ts";
import type { Saving } from "./saving/use-saving.ts";
import type { HomesControl } from "./use-homes.ts";
import { useLeaveHome } from "./use-leave-home.ts";

type Loaded = { floors: HomeFloor[]; fable: Fable | null };
type ReadingOpenerOptions = HomesControl & { ownerId: string; saving: Saving; show: (fable: Fable) => void };

const NOT_WAITING = "This home isn't waiting any more. It was opened or deleted elsewhere.";

export function useReadingOpener(options: ReadingOpenerOptions): (waiting: WaitingHome) => void {
  const { ownerId, saving, shownHome, job, show } = options;
  const { latest, fableForReading, edit, addFloors, openHome, setBuilding, comeIn } = shownHome;
  const leaveHome = useLeaveHome(saving, job);

  function putIn(waiting: WaitingHome, floors: HomeFloor[]): void {
    const adding = addingWaiting(latest(), waiting, floors);
    const refusal =
      adding.name === "replace-reading"
        ? edit(adding)
        : addFloors(adding, (now) => findFloorDrawnIn(now, floors.at(-1)?.picture));
    if (refusal) {
      throw new AppError(refusal.message);
    }
    setBuilding((now) => now && rememberTasks(now, floors));
  }

  function openAsNew({ title, roof, fable }: WaitingHome, floors: HomeFloor[]): void {
    requireFloors(floors);
    const { building } = shownHome;
    const known = building?.fableId === fable && building.id !== latest().id ? building : null;
    const joined = joinFloors(latest(), { id: known?.id ?? crypto.randomUUID(), title, roof }, floors);
    const shown = floors.length === 1 ? joined.shown : null;
    openHome({ home: { ...joined, shown }, saved: null, newId: fable });
    setBuilding(known && rememberTasks(known, floors));
  }

  function openInSample(waiting: WaitingHome, floors: HomeFloor[]): void {
    requireFloors(floors);
    openHome({ home: createSampleHome(), saved: null, newId: waiting.fable, isUnkept: true });
    setBuilding(null);
    putIn(waiting, floors);
  }

  async function open(waiting: WaitingHome, signal: AbortSignal): Promise<void> {
    const asker = { ownerId, signal };
    const load = async (): Promise<Loaded> => {
      job.report({ task: `Opening ${waiting.title}`, patience: WHILE_OPENING, pictures: [] });
      const floors = await openReady(waiting.id, asker);
      return { floors, fable: await findFable(waiting.fable, asker) };
    };
    if (fableForReading().id === waiting.fable) {
      const { floors } = await load();
      requireFloors(floors);
      putIn(waiting, floors);
      comeIn();
      return;
    }
    const loaded = await loadOnceSaved({ leaveHome, load, autosave: saving.autosave }, signal);
    if (loaded?.fable) {
      show(loaded.fable);
      if (loaded.floors.length > 0) {
        putIn(waiting, loaded.floors);
      }
    } else if (loaded && isFromSample(waiting)) {
      openInSample(waiting, loaded.floors);
    } else if (loaded) {
      openAsNew(waiting, loaded.floors);
    }
  }

  return (waiting) => {
    void job.run(async (signal) => open(waiting, signal));
  };
}

function isFromSample({ again, title }: WaitingHome): boolean {
  return again && title === SAMPLE_TITLE;
}

function requireFloors(floors: HomeFloor[]): void {
  if (floors.length === 0) {
    throw new AppError(NOT_WAITING);
  }
}

async function openReady(id: string, asker: Asker): Promise<HomeFloor[]> {
  const homes = await requestWaitingHomes(asker);
  const ready = homes
    .filter((home) => home.id === id)
    .flatMap(({ tasks }) => tasks.filter(({ state, isInFable }) => state === "done" && !isInFable));
  return Promise.all(ready.map(async (floor) => openFloor(floor, { reading: id, position: floor.position }, asker)));
}

async function findFable(id: string, { ownerId, signal }: Asker): Promise<Fable | null> {
  const fables = await requestFables(ownerId, signal);
  if (fables.some((fable) => fable.id === id)) {
    return requestFable({ id, ownerId }, signal);
  }
  await requireRoom(ownerId, signal);
  return null;
}
