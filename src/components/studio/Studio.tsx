"use client";

import type { ReactNode } from "react";

import type { FableSummary } from "../../lib/fable.ts";
import type { User } from "../../lib/user.ts";
import { useSession } from "../account/use-session.ts";
import { DesignerArea } from "./design/DesignerArea.tsx";
import { useOpenPanel } from "./dock/use-open-panel.ts";
import { DropArea } from "./DropArea.tsx";
import { HomeCorner } from "./menu/HomeCorner.tsx";
import { useHomeMenu } from "./menu/use-home-menu.ts";
import { useSaving } from "./saving/use-saving.ts";
import { StageSection } from "./StageSection.tsx";
import { useFableOpener } from "./use-fable-opener.ts";
import { useHomes } from "./use-homes.ts";
import { useViewChoices } from "./use-view-choices.ts";

export function Studio({ user, fables }: { user: User; fables: FableSummary[] }): ReactNode {
  const ownerId = user.id;
  const { noteSignedOut } = useSession();
  const panel = useOpenPanel();
  const menu = useHomeMenu(panel);
  const saving = useSaving(ownerId);
  const { autosave } = saving;
  const control = useHomes({ ownerId, saving, onSignedOut: noteSignedOut, onFloorsFound: menu.offerFloors });
  const { homes } = control;
  const { units, changeUnits, daylight, restoreView } = useViewChoices(autosave, homes.home.id);
  const opener = useFableOpener({
    ...control,
    ownerId,
    saving,
    fables,
    onRestore: restoreView,
    onStarted: () => panel.open("assistant"),
  });

  return (
    <DesignerArea ownerId={ownerId} homes={homes} autosave={autosave} panel={panel} onSignedOut={noteSignedOut}>
      <DropArea homes={homes} question={saving.question}>
        <HomeCorner
          user={user}
          homes={homes}
          units={units}
          saving={saving}
          opener={opener}
          menu={menu}
          openPanel={panel.name}
          isArriving={opener.isArriving}
        />
        <StageSection
          saving={saving}
          opener={opener}
          panel={panel}
          menu={menu}
          units={units}
          changeUnits={changeUnits}
          daylight={daylight}
          isArriving={opener.isArriving}
        />
      </DropArea>
    </DesignerArea>
  );
}
