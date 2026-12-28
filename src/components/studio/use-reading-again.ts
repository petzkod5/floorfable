import { asReadFloor } from "../../lib/home/read-floors.ts";
import type { Picture } from "../../lib/picture.ts";
import { AppError } from "../app-error.ts";
import { isDrawnIn, rememberFloors, shownFloor } from "./home.ts";
import type { HomeFloor } from "./home.ts";
import { WHILE_READING } from "./patience.ts";
import { readFloors } from "./readings/read-floors.ts";
import { useFloorAdder } from "./use-floor-adder.ts";
import type { FloorAdderOptions } from "./use-floor-adder.ts";

export function useReadingAgain(options: FloorAdderOptions): (picture: Picture) => void {
  const { waiting, shownHome, job } = options;
  const { home, latest, edit, setBuilding } = shownHome;
  const { findReader, tellMissing } = useFloorAdder(options);

  async function putBack(picture: Picture, floor: HomeFloor): Promise<void> {
    if (!latest().floors.some((one) => isDrawnIn(one, picture))) {
      setBuilding((now) => now && rememberFloors(now, [floor]));
      await waiting.refresh();
      throw new AppError(
        `${floor.name} isn't in the home any more, so its new reading wasn't put in. You can still add it.`,
      );
    }
    const refusal = edit({ name: "replace-reading", input: { picture, reading: asReadFloor(floor) } });
    if (refusal) {
      throw new AppError(refusal.message);
    }
  }

  return (picture) => {
    const { name, storey } = home.floors.find((floor) => isDrawnIn(floor, picture)) ?? shownFloor(home);
    const id = crypto.randomUUID();
    void job.run(async (signal) => {
      job.report({ task: `Reading ${name}`, patience: WHILE_READING, pictures: [], reading: id });
      const again = { ...home, id, floors: [{ name, storey, picture }], again: true };
      const { floors, missing } = await readFloors(again, await findReader(null, signal));
      const [floor] = floors;
      if (floor) {
        await putBack(picture, floor);
      }
      await tellMissing(missing);
    });
  };
}
