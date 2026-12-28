import { Suspense } from "react";
import type { ReactNode } from "react";

import type { LazyStage } from "../lazy-stage.ts";
import type { Destination } from "../stage/destination.ts";
import type { Drawing } from "../stage/draw/drawing.ts";
import type { Decorating } from "../stage/edit/editing.ts";
import type { Graphics } from "../stage/graphics.ts";
import type { FurnitureWindowControl } from "../stage/hand/carrying.ts";
import type { Photo } from "../stage/photo/use-photo.ts";
import type { Arranging } from "../stage/plan/arranging.ts";
import type { ViewTurns } from "../stage/view-turns.ts";
import { useIsAwake } from "../use-is-awake.ts";
import { LoadingHome } from "./LoadingHome.tsx";
import { PlanWindowTools } from "./plan/PlanWindowTools.tsx";
import type { Homes } from "./use-homes.ts";
import type { ViewSettings } from "./view-settings.ts";

type StudioStageProps = {
  stage: LazyStage;
  homes: Homes;
  settings: ViewSettings;
  graphics: Graphics;
  photo: Photo;
  decorating: Decorating;
  arranging: Arranging | null;
  drawing: Drawing | null;
  furnitureWindow: FurnitureWindowControl;
  turns: ViewTurns;
  onSay: (text: string) => void;
  onGoToRoom: (destination: Destination) => void;
};

export function StudioStage(props: StudioStageProps): ReactNode {
  const { stage: Stage, homes, settings, graphics, photo, decorating, arranging, turns, onSay, onGoToRoom } = props;
  const { home, mode, restarts, destination, poses, changeMode, changeFloor } = homes;
  const isAwake = useIsAwake();

  function leaveWalk(): void {
    if (mode === "walk") {
      changeMode("model");
    }
  }

  return (
    <>
      <Suspense>
        {isAwake && (
          <Stage
            house={home.house}
            floor={home.shown}
            mode={mode}
            restarts={restarts}
            destination={destination}
            units={settings.units}
            sun={settings.daylight.shown}
            furnished={settings.furnishing.isFurnished}
            furnitureLoading={settings.furnishing.loading}
            graphics={graphics}
            photo={photo}
            decorating={decorating}
            arranging={arranging}
            drawing={props.drawing}
            furnitureWindow={props.furnitureWindow}
            poses={poses}
            turns={turns}
            windowTools={
              <PlanWindowTools
                home={home}
                poses={poses}
                units={settings.units}
                onWalk={graphics.trouble ? null : () => changeMode("walk")}
              />
            }
            onChangeFloor={changeFloor}
            onSay={onSay}
            onGoToRoom={onGoToRoom}
            onLeaveWalk={leaveWalk}
          />
        )}
      </Suspense>
      <LoadingHome isLoading={graphics.isLoading} />
    </>
  );
}
