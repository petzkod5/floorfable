import { MAX_FLOOR_NAME } from "../../../lib/fable.ts";
import type { RoofPlan } from "../../../lib/house/roof-plan.ts";
import { itemAt } from "../../../lib/item-at.ts";
import type { Picture } from "../../../lib/picture.ts";
import { buildPlan, UnusablePlanError } from "../../../lib/plan/build.ts";
import type { TaskState } from "../../../lib/readings.ts";
import type { HomeFloor } from "../home.ts";
import { titleOf } from "../saving/work.ts";
import { followReading } from "./follow-reading.ts";
import type { Reader } from "./follow-reading.ts";
import { ReadingError } from "./reading-error.ts";
import { requestPlan } from "./readings-api.ts";
import { withUploads } from "./uploads.ts";

type FloorToRead = { name: string; storey: number; picture: Blob | Picture };
type HomeToRead = { title: string; roof: RoofPlan | null; floors: FloorToRead[]; again?: boolean };
export type FloorReader = Reader & { fableId: string | null };
type Read = (floor: HomeFloor, index: number) => void;

export async function readFloors(home: HomeToRead, reader: FloorReader, onRead?: Read): Promise<HomeFloor[]> {
  const { title, roof, floors, again = false } = home;
  const id = crypto.randomUUID();
  const outcomes = new Map<number, HomeFloor | Error>();

  async function noteOutcome(task: TaskState): Promise<void> {
    const { position } = task;
    const outcome = await openOutcome(id, task, { floor: itemAt(floors, position), reader });
    outcomes.set(position, outcome);
    if (!(outcome instanceof Error)) {
      onRead?.(outcome, position);
    }
  }

  await withUploads(
    floors.map(({ picture }) => picture),
    reader,
    async (ids) => {
      const named = floors.map(({ name, storey }, index) => ({
        name: labelOf(name),
        storey,
        picture: itemAt(ids, index),
      }));
      const reading = { id, title: titleOf({ title }), roof, fable: reader.fableId, again, floors: named };
      await followReading({ kind: "home", ...reading }, reader, noteOutcome);
    },
  );
  return floors.map((_, index) => {
    const outcome = outcomes.get(index);
    if (!outcome || outcome instanceof Error) {
      throw outcome ?? new ReadingError("interrupted");
    }
    return outcome;
  });
}

async function openOutcome(
  id: string,
  { position, problem }: TaskState,
  { floor, reader }: { floor: FloorToRead; reader: FloorReader },
): Promise<HomeFloor | Error> {
  if (problem !== null && problem !== "unusable-plan") {
    return new ReadingError(problem);
  }
  const { name, storey } = floor;
  const { plan: raw, picture } = await requestPlan(id, position, reader);
  const { width, height } = picture;
  try {
    const plan = buildPlan(raw);
    return { name, storey, picture: { id: picture.id }, width, height, raw, plan, arrangement: null };
  } catch (error) {
    if (error instanceof UnusablePlanError) {
      return error;
    }
    throw error;
  }
}

function labelOf(name: string): string {
  return name.replaceAll("\0", "").slice(0, MAX_FLOOR_NAME);
}
