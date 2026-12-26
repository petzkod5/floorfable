import type { ReactNode } from "react";

import type { Destination } from "../stage/destination.ts";
import type { Arranging } from "../stage/plan/arranging.ts";
import { DockPanel } from "./dock/DockPanel.tsx";
import type { FloorTools } from "./dock/floor-tools.ts";
import { FloorStack } from "./dock/FloorStack.tsx";
import type { PanelName } from "./dock/use-open-panel.ts";
import { AddPanel } from "./plan/AddPanel.tsx";
import { FurnitureMissing } from "./plan/FurnitureMissing.tsx";
import { PlanNotes } from "./plan/PlanNotes.tsx";
import type { Adding } from "./plan/use-arranging.ts";
import type { Homes } from "./use-homes.ts";
import type { ViewSettings } from "./view-settings.ts";
import { WalkView } from "./walk/WalkView.tsx";

type BesideStageProps = {
  homes: Homes;
  settings: ViewSettings;
  floors: FloorTools;
  open: PanelName | null;
  arranging: Arranging | null;
  adding: Adding;
  has3d: boolean;
  onGoToRoom: (destination: Destination) => void;
};

export function BesideStage(props: BesideStageProps): ReactNode {
  const { homes, settings, floors, open, arranging, adding, has3d, onGoToRoom } = props;
  const { home, mode, poses } = homes;
  const { furnishing } = settings;
  return (
    <>
      {mode === "walk" && has3d && (
        <WalkView house={home.house} poses={poses} settings={settings} onGoToRoom={onGoToRoom} />
      )}
      {mode === "plan" && (
        <>
          <PlanNotes home={home} arranging={arranging} />
          <DockPanel name="add" label="Add furniture" open={open}>
            {open === "add" && furnishing.isMissing && <FurnitureMissing furnishing={furnishing} />}
            {open === "add" && !furnishing.isMissing && (
              <AddPanel
                home={home}
                poses={poses}
                units={settings.units}
                coming={arranging?.coming ?? null}
                adding={adding}
              />
            )}
          </DockPanel>
        </>
      )}
      <FloorStack floors={floors} />
    </>
  );
}
