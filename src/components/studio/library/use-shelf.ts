import { useEffect } from "react";

import { MAX_FABLES } from "../../../lib/fable.ts";
import type { FableSummary } from "../../../lib/fable.ts";
import { useSession } from "../../account/use-session.ts";
import { useSavedFables } from "../../fables/use-saved-fables.ts";
import type { SavedFables } from "../../fables/use-saved-fables.ts";
import type { Autosave } from "../saving/autosave.ts";
import { removeFable } from "../saving/remove-fable.ts";
import { useSaveState } from "../saving/use-save-state.ts";
import { titleOf } from "../saving/work.ts";
import type { Work } from "../saving/work.ts";

type ShelfOptions = { ownerId: string; first: FableSummary[]; title: string; isOnShow: boolean };
export type Shelf = SavedFables & { shownId: string | null; isFull: boolean; titles: string[] };

export function useShelf(autosave: Autosave<Work>, { ownerId, first, title, isOnShow }: ShelfOptions): Shelf {
  const { wasSignedOut, noteSignedOut, noteSignedIn } = useSession();
  const shownId = useSaveState(autosave, ({ fableId }) => fableId);
  const isStoppedAtLimit = useSaveState(autosave, ({ status }) => status === "full");
  const isStoppedBySession = useSaveState(autosave, ({ status }) => status === "signed-out");
  const isSaved = useSaveState(autosave, ({ status }) => status === "saved");
  useEffect(() => {
    if (isStoppedBySession) {
      noteSignedOut();
    }
  }, [isStoppedBySession, noteSignedOut]);

  const saved = useSavedFables({
    ownerId,
    first,
    wasSignedOut,
    isListOpen: isOnShow,
    reloadKey: [shownId, isOnShow, isStoppedAtLimit, isOnShow && isSaved].join(" "),
    onDelete: async (id) => removeFable(autosave, id, ownerId),
    onSignedOut: noteSignedOut,
    onLoaded: ({ length }) => {
      noteSignedIn();
      autosave.resume("signed-out");
      if (length < MAX_FABLES) {
        autosave.resume("full");
      }
    },
  });
  const fables = saved.fables.map((fable) => (fable.id === shownId ? { ...fable, title: titleOf({ title }) } : fable));
  const titles = fables.map((fable) => fable.title);
  return { ...saved, fables, titles, shownId, isFull: fables.length >= MAX_FABLES };
}
