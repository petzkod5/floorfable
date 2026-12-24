"use client";

import { useState } from "react";
import type { ReactNode } from "react";

import type { FableSettings } from "../../lib/fable.ts";
import { visibleCoats } from "../../lib/plan/paint/coats.ts";
import type { Units } from "../../lib/plan/units.ts";
import type { User } from "../../lib/user.ts";
import { useSession } from "../account/use-session.ts";
import { SunPanel } from "../sun/SunPanel.tsx";
import { FablesSection } from "./FablesSection.tsx";
import { FloorPicker } from "./FloorPicker.tsx";
import { PlanDetails } from "./PlanDetails.tsx";
import { StageSection } from "./StageSection.tsx";
import { UploadBox } from "./UploadBox.tsx";
import { useFileDrop } from "./use-file-drop.ts";
import { useHomes } from "./use-homes.ts";
import { useSun } from "./use-sun.ts";

export function Studio({ user }: { user: User }): ReactNode {
  const [units, setUnits] = useState<Units>("ft");
  const { wasSignedOut, noteSignedOut } = useSession();
  const homes = useHomes(noteSignedOut);
  const { home, building, progress, problem, upload, cancel } = homes;
  const { pick, readAll, readAgain, changeRoof } = homes;
  const { isOn, sun, timesRestored, toggle, change, restore } = useSun();
  const { target, isDropping } = useFileDrop<HTMLElement>(upload);

  function restoreSettings(settings: FableSettings): void {
    setUnits(settings.units);
    restore(settings.sun);
  }

  return (
    <main ref={target} className="studio">
      <StageSection homes={homes} units={units} sun={isOn ? sun : null} />

      <SunPanel key={timesRestored} on={isOn} sun={sun} onToggle={toggle} onChange={change} />

      <aside className="sheet">
        <header>
          <h1>Upload a floor plan and walk through it in 3D.</h1>
        </header>
        <UploadBox isSignedIn={!wasSignedOut} progress={progress} problem={problem} onFile={upload} onCancel={cancel} />
        <FablesSection
          user={user}
          wasSignedOut={wasSignedOut}
          homes={homes}
          settings={{ units, sun: { on: isOn, settings: sun }, paint: visibleCoats(home.paint) }}
          onRestore={restoreSettings}
          onSignedOut={noteSignedOut}
        />
        {building && (
          <FloorPicker building={building} home={home} progress={progress} onPick={pick} onReadAll={readAll} />
        )}
        <PlanDetails
          home={home}
          units={units}
          busy={progress !== null}
          onChangeUnits={setUnits}
          onReadAgain={readAgain}
          onChangeRoof={changeRoof}
        />
      </aside>

      {isDropping && <div className="drop">Drop the floor plan to upload it</div>}
    </main>
  );
}
