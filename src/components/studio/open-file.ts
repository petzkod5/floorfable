import type { RoofPlan } from "../../lib/house/roof-plan.ts";
import { AppError } from "../app-error.ts";
import { findFloorsInFile } from "./find-floors-in-file.ts";
import type { CutFloor } from "./find-floors-in-file.ts";
import type { Reader } from "./readings/follow-reading.ts";
import { titleFromFile } from "./title-from-file.ts";

type OpenedFile = { title: string; note: string | null; floors: CutFloor[]; roof: RoofPlan | null };

export async function openFile(file: File, reader: Reader): Promise<OpenedFile> {
  const title = titleFromFile(file.name);
  const { picture, floors, roof, note } = await findFloorsInFile(file, reader);
  if (floors.length > 1) {
    return { title, note, floors, roof };
  }
  if (picture) {
    return { title, note, floors: [{ name: title, storey: 0, picture }], roof };
  }
  if (floors.length === 0) {
    const advice = note ?? "Try a different file, or upload a picture of the plan.";
    throw new AppError(`No complete floor plan was found in ${file.name}. ${advice}`);
  }
  return { title, note, floors, roof };
}
