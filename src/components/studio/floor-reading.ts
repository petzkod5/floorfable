import type { Picture } from "../../lib/picture.ts";
import { buildPlan } from "../../lib/plan/build.ts";
import { requestReading } from "./api.ts";
import type { HomeFloor } from "./home.ts";

export type Reader = { ownerId: string; fableId: string | null; signal: AbortSignal };
type FloorToRead = { name: string; storey: number; picture: Blob | Picture };

export async function readFloor(
  { name, storey, picture }: FloorToRead,
  reader: Reader,
  again = false,
): Promise<HomeFloor> {
  const reply = await requestReading(picture, { ...reader, again });
  const { id, width, height } = reply.picture;
  const plan = buildPlan(reply.plan);
  reader.signal.throwIfAborted();
  return { name, storey, picture: { id }, width, height, raw: reply.plan, plan, arrangement: null };
}
