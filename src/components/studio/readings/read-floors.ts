import { MAX_FLOOR_NAME } from "../../../lib/fable.ts";
import type { RoofPlan } from "../../../lib/house/roof-plan.ts";
import { itemAt } from "../../../lib/item-at.ts";
import type { Picture } from "../../../lib/picture.ts";
import type { TaskState } from "../../../lib/readings.ts";
import type { HomeFloor } from "../home.ts";
import { titleOf } from "../saving/work.ts";
import { followReading } from "./follow-reading.ts";
import type { Reader } from "./follow-reading.ts";
import { explainProblem, openFloor } from "./open-floor.ts";
import { withUploads } from "./uploads.ts";

type FloorToRead = { name: string; storey: number; picture: Blob | Picture };
type HomeToRead = { id: string; title: string; roof: RoofPlan | null; floors: FloorToRead[]; again?: boolean };
export type FloorReader = Reader & { fableId: string };
export type ReadFloors = { floors: (HomeFloor | null)[]; missing: string | null };
type Read = (floor: HomeFloor, index: number) => void;

export async function readFloors(home: HomeToRead, reader: FloorReader, onRead?: Read): Promise<ReadFloors> {
  const { id, title, roof, floors, again = false } = home;
  const read = new Map<number, HomeFloor>();
  const reasons = new Map<number, string>();

  async function noteOutcome({ position, problem }: TaskState): Promise<void> {
    const task = { reading: id, position };
    if (problem !== null) {
      reasons.set(position, await explainProblem(problem, task, reader));
      return;
    }
    const floor = await openFloor(itemAt(floors, position), task, reader);
    read.set(position, floor);
    onRead?.(floor, position);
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
  const missing = [...reasons].map(([position, why]) => `${itemAt(floors, position).name} couldn't be read. ${why}`);
  return { floors: floors.map((_, index) => read.get(index) ?? null), missing: missing.join(" ") || null };
}

function labelOf(name: string): string {
  return name.replaceAll("\0", "").slice(0, MAX_FLOOR_NAME);
}
