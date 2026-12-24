import { deleteFable } from "../../fables/fables-api.ts";
import { RefusedError } from "../../refused-error.ts";
import type { Autosave } from "./autosave.ts";
import type { Work } from "./work.ts";

export async function removeFable(autosave: Autosave<Work>, id: string, ownerId: string): Promise<void> {
  await autosave.hold(id);
  try {
    await deleteFable({ id, ownerId });
  } catch (error) {
    const isGoneAlready = error instanceof RefusedError && error.reason === "gone";
    if (!isGoneAlready) {
      autosave.release(id);
      throw error;
    }
  }
  autosave.forget(id);
}
