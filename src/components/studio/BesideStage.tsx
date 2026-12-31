import type { ReactNode } from "react";

import { DockPanel } from "./dock/DockPanel.tsx";
import { DrawPanel } from "./draw/DrawPanel.tsx";
import { FlooringPanel } from "./flooring/FlooringPanel.tsx";
import { SurfacePanel } from "./paint/SurfacePanel.tsx";
import type { PaintPlace } from "./paint/SurfacePanel.tsx";
import { AddPanel } from "./plan/AddPanel.tsx";
import { FurnitureMissing } from "./plan/FurnitureMissing.tsx";
import { FurnitureWindow } from "./plan/FurnitureWindow.tsx";
import { PlanNotes } from "./plan/PlanNotes.tsx";
import type { StudioParts } from "./studio-parts.ts";
import { ViewPad } from "./view-pad/ViewPad.tsx";
import { WalkView } from "./walk/WalkView.tsx";

type BesideStageProps = { studio: StudioParts };

export function BesideStage({ studio }: BesideStageProps): ReactNode {
  const { homes, settings, panel, decorating, moves, has3d, goToRoom, say } = studio;
  const { home, mode, poses } = homes;
  const isAdding = panel.name === "add";
  return (
    <>
      {mode === "walk" && has3d && (
        <WalkView house={home.house} poses={poses} settings={settings} onGoToRoom={goToRoom} />
      )}
      {mode === "walk" && isAdding && <FurnitureWindow studio={studio} />}
      {mode === "plan" && <PlanPanels studio={studio} />}
      <SurfacePanel place={placeToPaint(studio)} coloring={{ decorating, say }} />
      <ViewPad moves={moves} />
    </>
  );
}

function PlanPanels({ studio }: BesideStageProps): ReactNode {
  const { homes, settings, panel, arranging, adding, desk, layingFloors } = studio;
  const { units, furnishing } = settings;
  const { home, poses } = homes;
  const { name: open } = panel;
  const { drawing } = desk;
  const { flooring } = layingFloors;
  return (
    <>
      {!drawing && <PlanNotes home={home} arranging={arranging} />}
      <DockPanel name="add" label="Add furniture" open={open}>
        {open === "add" && furnishing.isMissing && <FurnitureMissing furnishing={furnishing} />}
        {open === "add" && !furnishing.isMissing && (
          <AddPanel home={home} poses={poses} units={units} coming={arranging?.coming ?? null} adding={adding} />
        )}
      </DockPanel>
      <DockPanel name="draw" label="Change rooms" open={open}>
        {drawing && <DrawPanel drawing={drawing} units={units} />}
      </DockPanel>
      <DockPanel name="flooring" label="Flooring" open={open}>
        {flooring && <FlooringPanel flooring={flooring} units={units} />}
      </DockPanel>
    </>
  );
}

function placeToPaint({ homes: { home, mode, poses }, settings: { daylight } }: StudioParts): PaintPlace {
  return {
    level: home.house.levels[home.shown ?? -1],
    stairs: home.house.stairs,
    walking: mode === "walk",
    poses,
    facing: daylight.sun?.facing ?? 0,
  };
}
