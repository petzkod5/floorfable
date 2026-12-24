import { furnishHouse } from "../../../lib/house/furnish-house.ts";
import type { BareHouse } from "../../../lib/house/furnish-house.ts";
import type { ShownPiece } from "../../../lib/plan/furniture/catalog.ts";
import { askWorker } from "../ask-worker.ts";
import { piecesSchema } from "./messages.ts";

export async function placeFurniture(house: BareHouse, cancelled: AbortSignal): Promise<ShownPiece[][] | null> {
  try {
    const worker = new Worker(new URL("furniture-worker.ts", import.meta.url), { type: "module" });
    return piecesSchema.parse(await askWorker(worker, house, cancelled));
  } catch (error) {
    if (cancelled.aborted) {
      return null;
    }
    console.warn("The furniture couldn't be placed in the background, so the page does it.", error);
    return furnishHouse(house);
  }
}
