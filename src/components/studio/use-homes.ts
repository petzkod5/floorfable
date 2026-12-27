import { itemAt } from "../../lib/item-at.ts";
import type { Picture } from "../../lib/picture.ts";
import { AppError } from "../app-error.ts";
import { requireRoom } from "../fables/fables-api.ts";
import { ONE_AT_A_TIME } from "./describe-waiting.ts";
import type { CutFloor } from "./find-floors-in-file.ts";
import { makeHome } from "./home.ts";
import type { Building, FloorChoice } from "./home.ts";
import { openFile } from "./open-file.ts";
import { WHILE_READING, WHILE_SEARCHING } from "./patience.ts";
import { readFloors } from "./readings/read-floors.ts";
import type { Saving } from "./saving/use-saving.ts";
import { useFloorReader } from "./use-floor-reader.ts";
import { useLatestJob } from "./use-latest-job.ts";
import type { LatestJob } from "./use-latest-job.ts";
import { useLeaveHome } from "./use-leave-home.ts";
import { useShownHome } from "./use-shown-home.ts";
import type { ShownHome } from "./use-shown-home.ts";

export type Homes = Omit<ShownHome, "editFromAbove" | "setBuilding" | "createUrl" | "idForReading"> &
  Pick<LatestJob, "progress" | "problem" | "reminders" | "cancel" | "clearProblem"> & {
    upload: (files: File[]) => void;
    pick: (choice: FloorChoice) => void;
    readAll: (building: Building) => void;
    readAgain: (picture: Picture) => void;
    isPreview?: boolean;
  };

type HomesOptions = { ownerId: string; saving: Saving; onSignedOut: () => void; onFloorsFound: () => void };
type Upload = Omit<Building, "floors">;
export type HomesControl = { homes: Homes; shownHome: ShownHome; job: LatestJob };

export function useHomes({ ownerId, saving, onSignedOut, onFloorsFound }: HomesOptions): HomesControl {
  const shownHome = useShownHome(saving.autosave);
  const job = useLatestJob(onSignedOut);
  const leaveHome = useLeaveHome(saving, job);
  const floorReader = useFloorReader({ ownerId, shownHome, job, leaveHome });
  const { openHome, setBuilding, createUrl } = shownHome;
  const { report, run } = job;

  async function openOnlyFloor(upload: Upload, cut: CutFloor, signal: AbortSignal): Promise<void> {
    const { id, title, roof } = upload;
    report({ task: `Reading ${title}`, patience: WHILE_READING, pictures: [cut.picture] });
    const reader = { ownerId, fableId: null, ...job.watchFor(signal) };
    const floor = itemAt(await readFloors({ title, roof, floors: [cut] }, reader), 0);
    const leaving = await leaveHome(signal);
    const building = { ...upload, floors: [{ ...cut, src: createUrl(cut.picture), floor }] };
    if (leaving === "stay") {
      setBuilding(building);
    } else {
      openHome({ home: makeHome({ id, title, floors: [floor], roof, shown: 0, paint: [] }), saved: null });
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
    const upload = { id: crypto.randomUUID(), ...found };
    if (floors.length === 1) {
      await openOnlyFloor(upload, itemAt(floors, 0), signal);
      return;
    }
    setBuilding({ ...upload, floors: floors.map((cut) => ({ ...cut, src: createUrl(cut.picture), floor: null })) });
    onFloorsFound();
  }

  const homes = {
    ...shownHome,
    ...job,
    ...floorReader,
    upload: ([file, ...others]: File[]) => {
      void run(async (signal) => {
        if (!file || others.length > 0) {
          throw new AppError(ONE_AT_A_TIME);
        }
        await open(file, signal);
      });
    },
  };
  return { homes, shownHome, job };
}
