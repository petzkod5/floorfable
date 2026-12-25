import { buildPlan } from "../../lib/plan/build.ts";
import { requestReading } from "./api.ts";
import type { CutFloor } from "./find-floors-in-file.ts";
import type { HomeFloor } from "./home.ts";

export type Reader = { ownerId: string; fableId: string | null; signal: AbortSignal };

export async function readFloor(
  { name, storey, picture }: CutFloor,
  reader: Reader,
  again = false,
): Promise<Omit<HomeFloor, "src">> {
  const { plan: raw, image } = await requestReading(picture, { ...reader, again });
  const plan = buildPlan(raw);
  reader.signal.throwIfAborted();
  return { name, storey, ...image, raw, plan, arrangement: null, uploadedPicture: picture };
}
