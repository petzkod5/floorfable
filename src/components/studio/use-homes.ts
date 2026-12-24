import { makeHome } from "./home.ts";
import type { Building, FloorChoice, Home } from "./home.ts";
import { openFile } from "./open-file.ts";
import { PATIENCE, useFloorReader } from "./use-floor-reader.ts";
import { useLatestJob } from "./use-latest-job.ts";
import type { LatestJob } from "./use-latest-job.ts";
import { useShownHome } from "./use-shown-home.ts";
import type { ShownHome } from "./use-shown-home.ts";

type LoadHome = (signal: AbortSignal, createUrl: ShownHome["createUrl"]) => Promise<Home>;

export type Homes = Omit<ShownHome, "editFromAbove" | "openFromAbove" | "setBuilding" | "createUrl"> &
  Pick<LatestJob, "progress" | "problem" | "cancel" | "clearProblem"> & {
    upload: (file: File) => void;
    pick: (choice: FloorChoice) => void;
    readAll: (building: Building) => void;
    readAgain: (picture: Blob) => void;
    openHome: (load: LoadHome) => void;
  };

type HomesOptions = { onSignedOut: () => void; onFloorsFound: () => void };

export function useHomes({ onSignedOut, onFloorsFound }: HomesOptions): Homes {
  const shownHome = useShownHome();
  const job = useLatestJob(onSignedOut);
  const { read, pick, readAll, readAgain } = useFloorReader(shownHome, job);
  const { openFromAbove, setBuilding, createUrl } = shownHome;
  const { report, run } = job;

  async function open(file: File, signal: AbortSignal): Promise<void> {
    report({ task: `Looking for floors in ${file.name}`, patience: "Usually under 15 seconds.", pictures: [] });
    const { title, note, floors, roof } = await openFile(file, signal);
    const id = createUrl(file);
    const [onlyFloor, ...otherFloors] = floors;
    if (onlyFloor && otherFloors.length === 0) {
      report({ task: `Reading ${title}`, patience: PATIENCE, pictures: [onlyFloor.picture] });
      const floor = await read({ ...onlyFloor, again: false, signal });
      openFromAbove(makeHome({ id, title, floors: [floor], roof, shown: 0, paint: [], saved: null }));
      setBuilding(null);
    } else {
      const choices = floors.map((floor) => ({ ...floor, src: createUrl(floor.picture), floor: null }));
      setBuilding({ id, title, note, roof, floors: choices });
      onFloorsFound();
    }
  }

  function openHome(load: LoadHome): void {
    void run(async (signal) => {
      report({ task: "Opening your Fable", patience: "This usually takes a second or two.", pictures: [] });
      const loaded = await load(signal, createUrl);
      openFromAbove(loaded);
      setBuilding(null);
    });
  }

  return {
    ...shownHome,
    ...job,
    upload: (file) => {
      void run(async (signal) => open(file, signal));
    },
    pick,
    readAll,
    readAgain,
    openHome,
  };
}
