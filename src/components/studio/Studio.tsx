"use client";

import { useState } from "react";
import type { ReactNode } from "react";

import type { FableSettings } from "../../lib/fable.ts";
import { visibleCoats } from "../../lib/plan/paint/coats.ts";
import type { Units } from "../../lib/plan/units.ts";
import type { User } from "../../lib/user.ts";
import { useSession } from "../account/use-session.ts";
import { useOpenPanel } from "./dock/use-open-panel.ts";
import { HomeCorner } from "./menu/HomeCorner.tsx";
import { useHomeMenu } from "./menu/use-home-menu.ts";
import { StageSection } from "./StageSection.tsx";
import { useFileDrop } from "./use-file-drop.ts";
import { useHomes } from "./use-homes.ts";
import { useSun } from "./use-sun.ts";

export function Studio({ user }: { user: User }): ReactNode {
  const [units, setUnits] = useState<Units>("ft");
  const { noteSignedOut } = useSession();
  const panel = useOpenPanel();
  const menu = useHomeMenu(panel);
  const homes = useHomes({ onSignedOut: noteSignedOut, onFloorsFound: menu.offerFloors });
  const daylight = useSun();
  const { isOn, sun, restore } = daylight;
  const { target, isDropping } = useFileDrop<HTMLElement>(homes.upload);

  function restoreSettings(settings: FableSettings): void {
    setUnits(settings.units);
    restore(settings.sun);
  }

  return (
    <main ref={target} className="studio">
      <HomeCorner
        user={user}
        homes={homes}
        settings={{ units, sun: { on: isOn, settings: sun }, paint: visibleCoats(homes.home.paint) }}
        menu={menu}
        openPanel={panel.name}
        onRestore={restoreSettings}
      />
      <StageSection homes={homes} panel={panel} units={units} changeUnits={setUnits} daylight={daylight} />
      {isDropping && <div className="drop">Drop the floor plan to upload it</div>}
    </main>
  );
}
