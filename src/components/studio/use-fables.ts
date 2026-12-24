import type { FableSettings } from "../../lib/fable.ts";
import { buildPlan } from "../../lib/plan/build.ts";
import type { User } from "../../lib/user.ts";
import { changeFable, createFable, requestFable, requestPicture, requestSavedPicture } from "../fables/fables-api.ts";
import type { Homes } from "./use-homes.ts";

type FablesOptions = {
  user: User | null;
  homes: Homes;
  settings: FableSettings;
  onRestore: (settings: FableSettings) => void;
};

type Fables = {
  shownId: string | null;
  save: (asCopy: boolean) => Promise<void>;
  open: (id: string) => void;
  forget: (id: string) => void;
};

export function useFables({ user, homes, settings, onRestore }: FablesOptions): Fables {
  const { home, changeHome, openHome } = homes;
  const ownerId = user?.id ?? "";
  const shownId = home.saved?.ownerId === ownerId ? home.saved.id : null;

  async function save(asCopy: boolean): Promise<void> {
    const { src, raw: plan, arrangement, width, height, uploadedPicture } = home;
    const title = home.title.trim();
    if (shownId !== null && !asCopy) {
      await changeFable({ id: shownId, ownerId }, { title, plan, arrangement, settings });
      return;
    }
    const picture = uploadedPicture ?? (await requestPicture(src));
    const id = await createFable({ ownerId, title, plan, arrangement, settings, picture, width, height });
    changeHome(src, { saved: { id, ownerId } });
  }

  function open(id: string): void {
    openHome(async (signal) => {
      const fable = await requestFable({ id, ownerId }, signal);
      const uploadedPicture = await requestSavedPicture({ id, ownerId }, signal);
      const { title, width, height, plan: raw, arrangement } = fable;
      const plan = buildPlan(raw);
      signal.throwIfAborted();
      onRestore(fable.settings);
      const { paint } = fable.settings;
      return { title, width, height, raw, plan, arrangement, paint, uploadedPicture, saved: { id, ownerId } };
    });
  }

  function forget(id: string): void {
    if (id === shownId) {
      changeHome(home.src, { saved: null });
    }
  }

  return { shownId, save, open, forget };
}
