import type { ReactNode } from "react";

import type { Destination } from "../stage/destination.ts";
import type { Arranging } from "../stage/plan/arranging.ts";
import type { FloorTools } from "./dock/floor-tools.ts";
import { FloorStack } from "./dock/FloorStack.tsx";
import { PlanNotes } from "./plan/PlanNotes.tsx";
import type { Homes } from "./use-homes.ts";
import type { ViewSettings } from "./view-settings.ts";
import { WalkView } from "./walk/WalkView.tsx";

type BesideStageProps = {
  homes: Homes;
  settings: ViewSettings;
  floors: FloorTools;
  arranging: Arranging | null;
  onGoToRoom: (destination: Destination) => void;
};

export function BesideStage({ homes, settings, floors, arranging, onGoToRoom }: BesideStageProps): ReactNode {
  const { home, mode, poses } = homes;
  return (
    <>
      {mode === "walk" && <WalkView house={home.house} poses={poses} settings={settings} onGoToRoom={onGoToRoom} />}
      {mode === "plan" && <PlanNotes home={home} arranging={arranging} />}
      <FloorStack floors={floors} />
    </>
  );
}
