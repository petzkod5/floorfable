import type { ReactNode } from "react";

import { LazyStage } from "../LazyStage.tsx";
import type { Destination } from "../stage/destination.ts";
import type { Decorating } from "../stage/edit/editing.ts";
import type { Graphics } from "../stage/graphics.ts";
import type { Photo } from "../stage/photo/use-photo.ts";
import type { Arranging } from "../stage/plan/arranging.ts";
import { PlanWindowTools } from "./plan/PlanWindowTools.tsx";
import type { Homes } from "./use-homes.ts";
import type { ViewSettings } from "./view-settings.ts";

type StudioStageProps = {
  homes: Homes;
  settings: ViewSettings;
  graphics: Graphics;
  photo: Photo;
  decorating: Decorating;
  arranging: Arranging | null;
  onGoToRoom: (destination: Destination) => void;
};

export function StudioStage(props: StudioStageProps): ReactNode {
  const { homes, settings, graphics, photo, decorating, arranging, onGoToRoom } = props;
  const { home, mode, destination, poses, changeMode, changeFloor } = homes;

  function leaveWalk(): void {
    if (mode === "walk") {
      changeMode("model");
    }
  }

  return (
    <LazyStage
      house={home.house}
      floor={home.shown}
      mode={mode}
      destination={destination}
      units={settings.units}
      sun={settings.daylight.shown}
      furnished={settings.isFurnished}
      graphics={graphics}
      photo={photo}
      decorating={decorating}
      arranging={arranging}
      poses={poses}
      windowTools={
        <PlanWindowTools
          home={home}
          poses={poses}
          units={settings.units}
          onWalk={graphics.trouble ? null : () => changeMode("walk")}
        />
      }
      onChangeFloor={changeFloor}
      onGoToRoom={onGoToRoom}
      onLeaveWalk={leaveWalk}
    />
  );
}
