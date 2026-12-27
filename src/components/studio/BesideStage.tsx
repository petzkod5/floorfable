import type { ReactNode } from "react";

import type { Destination } from "../stage/destination.ts";
import type { Arranging } from "../stage/plan/arranging.ts";
import { DockPanel } from "./dock/DockPanel.tsx";
import type { FloorTools } from "./dock/floor-tools.ts";
import { FloorStack } from "./dock/FloorStack.tsx";
import type { OpenPanel } from "./dock/use-open-panel.ts";
import type { Coloring } from "./paint/coloring.ts";
import { SurfacePanel } from "./paint/SurfacePanel.tsx";
import type { PaintPlace } from "./paint/SurfacePanel.tsx";
import { AddPanel } from "./plan/AddPanel.tsx";
import { FurnitureMissing } from "./plan/FurnitureMissing.tsx";
import { FurnitureWindow } from "./plan/FurnitureWindow.tsx";
import { PlanNotes } from "./plan/PlanNotes.tsx";
import type { Adding } from "./plan/use-adding.ts";
import type { Homes } from "./use-homes.ts";
import type { ViewMove } from "./view-pad/view-moves.ts";
import { ViewPad } from "./view-pad/ViewPad.tsx";
import type { ViewSettings } from "./view-settings.ts";
import { WalkView } from "./walk/WalkView.tsx";

type BesideStageProps = {
  homes: Homes;
  settings: ViewSettings;
  floors: FloorTools;
  panel: OpenPanel;
  arranging: Arranging | null;
  adding: Adding;
  has3d: boolean;
  coloring: Coloring;
  moves: ViewMove[];
  onGoToRoom: (destination: Destination) => void;
};

export function BesideStage(props: BesideStageProps): ReactNode {
  const { homes, settings, floors, panel, arranging, adding, has3d, coloring, moves, onGoToRoom } = props;
  const { home, mode, poses } = homes;
  const { furnishing } = settings;
  const { name: open, close } = panel;
  const isAdding = open === "add";
  const furniture =
    isAdding &&
    (furnishing.isMissing ? (
      <FurnitureMissing furnishing={furnishing} />
    ) : (
      <AddPanel home={home} poses={poses} units={settings.units} coming={arranging?.coming ?? null} adding={adding} />
    ));
  return (
    <>
      {mode === "walk" && has3d && (
        <WalkView house={home.house} poses={poses} settings={settings} onGoToRoom={onGoToRoom} />
      )}
      {mode === "walk" && isAdding && (
        <FurnitureWindow label={nameWindow(adding)} onClose={close}>
          {furniture}
        </FurnitureWindow>
      )}
      {mode === "plan" && (
        <>
          <PlanNotes home={home} arranging={arranging} />
          <DockPanel name="add" label="Add furniture" open={open}>
            {furniture}
          </DockPanel>
        </>
      )}
      <SurfacePanel place={placeToPaint(homes, settings)} coloring={coloring} />
      <ViewPad moves={moves} />
      <FloorStack floors={floors} />
    </>
  );
}

function nameWindow({ swapping }: Adding): string {
  return swapping ? "Swap furniture" : "Add furniture";
}

function placeToPaint({ home, mode, poses }: Homes, { daylight }: ViewSettings): PaintPlace {
  return {
    level: home.house.levels[home.shown ?? -1],
    stairs: home.house.stairs,
    walking: mode === "walk",
    poses,
    facing: daylight.sun?.facing ?? 0,
  };
}
