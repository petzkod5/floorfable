import { Suspense } from "react";
import type { ReactNode } from "react";

import type { LazyStage } from "../lazy-stage.ts";
import { useIsAwake } from "../use-is-awake.ts";
import { LoadingHome } from "./LoadingHome.tsx";
import { PlanWindowTools } from "./plan/PlanWindowTools.tsx";
import type { StudioParts } from "./studio-parts.ts";
import type { StageParts } from "./use-studio-parts.ts";
import { WalkActions } from "./walk/WalkActions.tsx";

type StudioStageProps = { stage: LazyStage; studio: StudioParts; parts: StageParts };

export function StudioStage({ stage: Stage, studio, parts }: StudioStageProps): ReactNode {
  const { homes, settings, desk, decorating, arranging, say, goToRoom } = studio;
  const { graphics, photo, furnitureWindow, turns } = parts;
  const { home, mode, restarts, destination, poses, changeMode, changeFloor } = homes;
  const isAwake = useIsAwake();

  function leaveWalk(): void {
    if (mode === "walk") {
      changeMode("model");
    }
  }

  return (
    <WalkActions studio={studio} isPhotoOpen={photo.isOpen}>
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
            flooring={home.flooring}
            laying={studio.layingFloors.flooring}
            areas={studio.layingFloors.flooring?.areas.board ?? null}
            arranging={arranging}
            drawing={desk.drawing?.board ?? null}
            furnitureWindow={furnitureWindow}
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
            onSay={say}
            onGoToRoom={goToRoom}
            onLeaveWalk={leaveWalk}
          />
        )}
      </Suspense>
      <LoadingHome isLoading={graphics.isLoading} />
    </WalkActions>
  );
}
