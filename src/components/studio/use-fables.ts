import type { FableSettings } from "../../lib/fable.ts";
import type { User } from "../../lib/user.ts";
import { changeFable, createFable, replaceFable, requestFable } from "../fables/fables-api.ts";
import { homeFromFable, isOneFloor, toStoredHome } from "./stored-home.ts";
import type { Homes } from "./use-homes.ts";

type FablesOptions = {
  user: User;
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
  const ownerId = user.id;
  const shownId = home.saved?.ownerId === ownerId ? home.saved.id : null;

  async function save(asCopy: boolean): Promise<void> {
    const { pictures, ...stored } = await toStoredHome(home);
    if (shownId === null || asCopy) {
      const id = await createFable({ ownerId, settings, pictures, ...stored });
      changeHome(home.id, { saved: { id, ownerId } });
    } else if (isOneFloor(home)) {
      const { title, plan, arrangement } = stored;
      await changeFable({ id: shownId, ownerId }, { title, plan, arrangement, settings });
    } else {
      await replaceFable(shownId, { ownerId, settings, pictures, ...stored });
    }
  }

  function open(id: string): void {
    openHome(async (signal, createUrl) => {
      const fable = await requestFable({ id, ownerId }, signal);
      const opened = await homeFromFable(fable, { ownerId, signal, createUrl });
      onRestore(fable.settings);
      return opened;
    });
  }

  function forget(id: string): void {
    if (id === shownId) {
      changeHome(home.id, { saved: null });
    }
  }

  return { shownId, save, open, forget };
}
