"use client";

import { useState } from "react";
import type { ReactNode } from "react";

import type { Units } from "../../lib/plan/units.ts";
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

export function Studio({ user }: { user: User }): ReactNode {
  const ownerId = user.id;
  const [units, setUnits] = useState<Units>("ft");
  const { noteSignedOut } = useSession();
  const panel = useOpenPanel();
  const menu = useHomeMenu(panel);
  const daylight = useSun();
  const saving = useSaving(ownerId);
  const control = useHomes({ ownerId, saving, onSignedOut: noteSignedOut, onFloorsFound: menu.offerFloors });
  const opener = useFableOpener({ ...control, ownerId, saving, onRestore: restoreView });
  const { homes } = control;
  useSavedView(saving.autosave, { homeId: homes.home.id, units, daylight });

  function restoreView(view: View): void {
    setUnits(view.units);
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
      />
      <StageSection homes={homes} panel={panel} units={units} changeUnits={setUnits} daylight={daylight} />
    </DropArea>
  );
}
