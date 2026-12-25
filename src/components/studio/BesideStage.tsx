import type { ReactNode } from "react";

import type { ArrangedPiece } from "../../lib/arrangement.ts";
import type { Destination } from "../stage/destination.ts";
import type { Arranging } from "../stage/plan/arranging.ts";
import { DockPanel } from "./dock/DockPanel.tsx";
import type { FloorTools } from "./dock/floor-tools.ts";
import { FloorStack } from "./dock/FloorStack.tsx";
import type { PanelName } from "./dock/use-open-panel.ts";
import { AddPanel } from "./plan/AddPanel.tsx";
import { PlanNotes } from "./plan/PlanNotes.tsx";
import type { Homes } from "./use-homes.ts";
import type { ViewSettings } from "./view-settings.ts";
import { WalkView } from "./walk/WalkView.tsx";

type BesideStageProps = {
  homes: Homes;
  settings: ViewSettings;
  floors: FloorTools;
  open: PanelName | null;
  arranging: Arranging | null;
  onPickUp: (piece: ArrangedPiece) => void;
  onGoToRoom: (destination: Destination) => void;
};

export function BesideStage(props: BesideStageProps): ReactNode {
  const { homes, settings, floors, open, arranging, onPickUp, onGoToRoom } = props;
  const { home, mode, poses } = homes;
  return (
    <>
      {mode === "walk" && <WalkView house={home.house} poses={poses} settings={settings} onGoToRoom={onGoToRoom} />}
      {mode === "plan" && (
        <>
          <PlanNotes home={home} arranging={arranging} />
          <DockPanel name="add" label="Add furniture" open={open}>
            {open === "add" && (
              <AddPanel
                home={home}
                poses={poses}
                units={settings.units}
                coming={arranging?.coming ?? null}
                onPickUp={onPickUp}
              />
            )}
          </DockPanel>
        </>
      )}
      <FloorStack floors={floors} />
    </>
  );
}
