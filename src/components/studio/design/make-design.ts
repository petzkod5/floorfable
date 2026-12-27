import type { Design, DesignScope } from "../../../lib/design/design.ts";
import { AppError } from "../../app-error.ts";
import type { Patience } from "../patience.ts";
import type { Reader } from "../readings/follow-reading.ts";
import type { Autosave } from "../saving/autosave.ts";
import type { Work } from "../saving/work.ts";
import { followDesign } from "./follow-design.ts";
import type { TasteControl } from "./use-taste.ts";

type ToDesign = { scope: DesignScope; autosave: Autosave<Work>; taste: TasteControl };

export const WHILE_DESIGNING: Patience = { text: "A whole home can take a few minutes.", seconds: 600 };
const UNSAVED = "Your latest changes couldn't be saved, so the design can't start yet. Try again in a moment.";

export async function makeDesign(
  { scope, autosave, taste }: ToDesign,
  follower: Reader,
): Promise<{ id: string; design: Design }> {
  const areSaved = await Promise.all([autosave.finish(), taste.finish()]);
  const { fableId: fable } = autosave.getState();
  if (fable === null || areSaved.includes(false)) {
    throw new AppError(UNSAVED);
  }
  const id = crypto.randomUUID();
  return { id, design: await followDesign({ ...scope, id, fable }, follower) };
}
