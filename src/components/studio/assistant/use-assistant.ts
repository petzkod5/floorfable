import { useEffect, useLayoutEffect, useMemo, useSyncExternalStore } from "react";

import type { Change } from "../../../lib/actions/action.ts";
import { describePlace } from "../../../lib/assistant/describe-place.ts";
import type { OpenHome } from "../../../lib/home/home.ts";
import { isStarter } from "../../../lib/home/starter-home.ts";
import { useSession } from "../../account/use-session.ts";
import { AppError } from "../../app-error.ts";
import { KEEP_OR_DISCARD } from "../design/preview.ts";
import type { OpenPanel } from "../dock/use-open-panel.ts";
import { removeFable } from "../saving/remove-fable.ts";
import { useSaveState } from "../saving/use-save-state.ts";
import type { Saving } from "../saving/use-saving.ts";
import type { FableOpener } from "../use-fable-opener.ts";
import type { Homes } from "../use-homes.ts";
import type { Painting } from "../use-painting.ts";
import type { ViewSettings } from "../view-settings.ts";
import type { Hands, Offer, Workplace } from "./bench.ts";
import type { ChatState } from "./chat-state.ts";
import { Chat } from "./chat.ts";

export type Assistant = {
  chat: Chat;
  state: ChatState;
  isBusyElsewhere: boolean;
  isNewHome: boolean;
  accept: (offer: Offer) => void;
};
type AssistantOptions = {
  homes: Homes;
  painting: Painting;
  has3d: boolean;
  settings: ViewSettings;
  saving: Saving;
  opener: FableOpener;
  panel: OpenPanel;
  say: (text: string) => void;
};

export function useAssistant(options: AssistantOptions): Assistant {
  const { homes, saving, opener, panel, say } = options;
  const { autosave } = saving;
  const { userId: ownerId, noteSignedOut } = useSession();
  const chat = useMemo(() => new Chat(ownerId), [ownerId]);
  const state = useSyncExternalStore(chat.subscribe, chat.getState, chat.getState);
  const fableId = useSaveState(autosave, (now) => now.fableId);
  const isOpen = panel.name === "assistant";

  useLayoutEffect(() => {
    chat.moveTo(workplaceOf(options, noteSignedOut));
  });
  useEffect(() => {
    chat.show(fableId);
    if (isOpen) {
      void chat.read();
    }
  }, [chat, fableId, isOpen]);
  useEffect(() => stopWhenLeaving(chat), [chat]);

  async function remove(id: string, name: string): Promise<void> {
    try {
      await removeFable(autosave, id, ownerId);
      say(`Deleted ${name}`);
    } catch (error) {
      chat.report(error);
    }
  }

  function accept({ id, deed }: Offer): void {
    chat.dropOffer(id);
    if (deed.kind === "read-again") {
      homes.readAgain(deed.picture);
    } else if (deed.kind === "open") {
      opener.open(deed.fable);
    } else {
      void remove(deed.fable, deed.name);
    }
  }

  return { chat, state, isBusyElsewhere: homes.progress !== null, isNewHome: isStarter(homes.home), accept };
}

function stopWhenLeaving(chat: Chat): () => void {
  const leave = (): void => chat.leave();
  globalThis.addEventListener("pagehide", leave);
  return () => {
    globalThis.removeEventListener("pagehide", leave);
    leave();
  };
}

function workplaceOf(options: AssistantOptions, onSignedOut: () => void): Workplace {
  const { homes, saving } = options;
  const { autosave } = saving;
  const opened = (): OpenHome => ({ home: homes.latest(), view: autosave.work.view });
  return {
    hands: handsOf(options, opened),
    fableId: () => autosave.getState().fableId,
    save: async () => saveFirst(autosave),
    describe: () => describePlace(opened(), { mode: homes.mode, shown: homes.latest().shown, pose: homes.poses.get() }),
    onSignedOut,
  };
}

function handsOf({ homes, painting, has3d, settings, saving }: AssistantOptions, opened: () => OpenHome): Hands {
  const { autosave } = saving;
  const { daylight, changeUnits } = settings;
  const move = (go: () => void): void => {
    painting.stopChoosing();
    go();
  };

  function take(message: string, after: OpenHome, change: Change): void {
    const before = opened();
    if (after.home !== before.home) {
      stopInPreview(homes);
      homes.takeFrom(message, after.home, change);
    }
    autosave.change({ ...autosave.work, view: after.view });
    if (after.view.units !== before.view.units) {
      changeUnits(after.view.units);
    }
    if (after.view.sun !== before.view.sun) {
      daylight.restore(after.view.sun);
    }
  }

  return {
    has3d,
    opened,
    take,
    showView: (mode) => move(() => homes.changeMode(mode)),
    goToRoom: (destination) => move(() => homes.goToRoom(destination, has3d ? "walk" : "plan")),
    undo: () => {
      stopInPreview(homes);
      return homes.undo();
    },
    redo: () => {
      stopInPreview(homes);
      return homes.redo();
    },
  };
}

function stopInPreview({ isPreview = false }: Homes): void {
  if (isPreview) {
    throw new AppError(KEEP_OR_DISCARD);
  }
}

async function saveFirst(autosave: Saving["autosave"]): Promise<string | null> {
  const { fableId, status } = autosave.getState();
  if (fableId !== null) {
    return fableId;
  }
  if (status === "unkept") {
    autosave.startAgain();
  }
  await autosave.finish();
  return autosave.getState().fableId;
}
