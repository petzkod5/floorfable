"use client";

import type { ReactNode } from "react";

import type { FableSummary } from "../../lib/fable.ts";
import type { User } from "../../lib/user.ts";
import { useSession } from "../account/use-session.ts";
import { useOpenPanel } from "./dock/use-open-panel.ts";
import { DropArea } from "./DropArea.tsx";
import { HomeCorner } from "./menu/HomeCorner.tsx";
import { useHomeMenu } from "./menu/use-home-menu.ts";
import { useSavedView } from "./saving/use-saved-view.ts";
import { useSaving } from "./saving/use-saving.ts";
import type { View } from "./saving/work.ts";
import { StageSection } from "./StageSection.tsx";
import { useFableOpener } from "./use-fable-opener.ts";
import { useHomes } from "./use-homes.ts";
import { useSun } from "./use-sun.ts";
import { useUnits } from "./use-units.ts";

export function Studio({ user, fables }: { user: User; fables: FableSummary[] }): ReactNode {
  const ownerId = user.id;
  const { noteSignedOut } = useSession();
  const panel = useOpenPanel();
  const menu = useHomeMenu(panel);
  const daylight = useSun();
  const saving = useSaving(ownerId);
  const control = useHomes({ ownerId, saving, onSignedOut: noteSignedOut, onFloorsFound: menu.offerFloors });
  const { homes } = control;
  const { units, change: changeUnits, restore: restoreUnits } = useUnits(homes.home.id);
  const opener = useFableOpener({ ...control, ownerId, saving, fables, onRestore: restoreView });
  useSavedView(saving.autosave, { homeId: homes.home.id, units, daylight });

  function restoreView(homeId: string, view: View): void {
    restoreUnits(homeId, view.units);
    daylight.restore(view.sun);
  }

  return (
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
        homes={homes}
        panel={panel}
        menu={menu}
        units={units}
        changeUnits={changeUnits}
        daylight={daylight}
        isArriving={opener.isArriving}
      />
    </DropArea>
  );
}
