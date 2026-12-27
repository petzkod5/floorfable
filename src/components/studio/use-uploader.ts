import { makeHome } from "../../lib/home/home.ts";
import { itemAt } from "../../lib/item-at.ts";
import { AppError } from "../app-error.ts";
import { requireRoom } from "../fables/fables-api.ts";
import { ONE_AT_A_TIME } from "./describe-waiting.ts";
import type { CutFloor } from "./find-floors-in-file.ts";
import type { Building, HomeFloor } from "./home.ts";
import { openFile } from "./open-file.ts";
import { WHILE_READING, WHILE_SEARCHING } from "./patience.ts";
import { readFloors } from "./readings/read-floors.ts";
import { useFloorAdder } from "./use-floor-adder.ts";
import type { FloorAdderOptions } from "./use-floor-adder.ts";

type Upload = Omit<Building, "floors">;

export function useUploader(options: FloorAdderOptions, onFloorsFound: () => void): (files: File[]) => void {
  const { ownerId, shownHome, job, leaveHome } = options;
  const { openHome, setBuilding, createUrl } = shownHome;
  const { report, run } = job;
  const { tellMissing } = useFloorAdder(options);

  async function readOnlyFloor(upload: Upload, cut: CutFloor, signal: AbortSignal): Promise<HomeFloor | null> {
    const { title, roof, fableId } = upload;
    const id = crypto.randomUUID();
    report({ task: `Reading ${title}`, patience: WHILE_READING, pictures: [cut.picture], reading: id });
    const reader = { ownerId, fableId, ...job.watchFor(signal) };
    const { floors, missing } = await readFloors({ id, title, roof, floors: [cut] }, reader);
    await tellMissing(missing);
    return itemAt(floors, 0);
  }

  async function openOnlyFloor(upload: Upload, cut: CutFloor, signal: AbortSignal): Promise<void> {
    const floor = await readOnlyFloor(upload, cut, signal);
    if (!floor) {
      return;
    }
    const { id, title, roof, fableId } = upload;
    const leaving = await leaveHome(signal);
    const building = { ...upload, floors: [{ ...cut, src: createUrl(cut.picture), floor }] };
    if (leaving === "stay") {
      setBuilding(building);
    } else {
      const home = makeHome({ id, title, floors: [floor], roof, shown: 0, paint: [] });
      openHome({ home, saved: null, newId: fableId });
      setBuilding(upload.note === null ? null : building);
    }
    if (upload.note !== null) {
      onFloorsFound();
    }
  }

  async function open(file: File, signal: AbortSignal): Promise<void> {
    report({ task: `Looking for floors in ${file.name}`, patience: WHILE_SEARCHING, pictures: [] });
    await requireRoom(ownerId, signal);
    const { floors, ...found } = await openFile(file, { ownerId, ...job.watchFor(signal) });
    const upload = { id: crypto.randomUUID(), fableId: crypto.randomUUID(), ...found };
    if (floors.length === 1) {
      await openOnlyFloor(upload, itemAt(floors, 0), signal);
      return;
    }
    setBuilding({ ...upload, floors: floors.map((cut) => ({ ...cut, src: createUrl(cut.picture), floor: null })) });
    onFloorsFound();
  }

  return ([file, ...others]) => {
    void run(async (signal) => {
      if (!file || others.length > 0) {
        throw new AppError(ONE_AT_A_TIME);
      }
      await open(file, signal);
    });
  };
}
