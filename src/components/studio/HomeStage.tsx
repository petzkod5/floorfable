import type { ReactNode } from "react";

import { LazyStage } from "../LazyStage.tsx";
import type { Destination } from "../stage/destination.ts";
import { usePhoto } from "../stage/photo/use-photo.ts";
import { DockArea } from "./dock/DockArea.tsx";
import { FloorStack } from "./dock/FloorStack.tsx";
import { studioTools } from "./dock/studio-tools.ts";
import { useNotice } from "./dock/use-notice.ts";
import type { OpenPanel } from "./dock/use-open-panel.ts";
import { useShortcuts } from "./dock/use-shortcuts.ts";
import { PlanWindowTools } from "./plan/PlanWindowTools.tsx";
import { roofOver } from "./roof-over.ts";
import type { Homes } from "./use-homes.ts";
import { usePainting } from "./use-painting.ts";
import type { ViewSettings } from "./view-settings.ts";
import { WalkView } from "./walk/WalkView.tsx";

type HomeStageProps = { homes: Homes; panel: OpenPanel; settings: ViewSettings };

export function HomeStage({ homes, panel, settings }: HomeStageProps): ReactNode {
  const { home, mode, destination, poses, changeMode, changeFloor } = homes;
  const painting = usePainting(homes, panel);
  const photo = usePhoto(() => roofOver(homes));
  const { notice, say } = useNotice();
  const { tools, floors } = studioTools({ homes, settings, panel, painting, photo, say });
  const isBusy = photo.isOpen || painting.decorating.choice?.step === "wheel";
  useShortcuts(isBusy ? [] : [...tools.flat(), floors.up, floors.down]);

  function goToRoom(next: Destination): void {
    panel.close();
    painting.stopChoosing();
    homes.goToRoom(next);
  }

  function leaveWalk(): void {
    if (mode === "walk") {
      changeMode("model");
    }
  }

  return (
    <>
      <LazyStage
        house={home.house}
        floor={home.shown}
        mode={mode}
        destination={destination}
        units={settings.units}
        sun={settings.daylight.shown}
        furnished={settings.isFurnished}
        photo={photo}
        decorating={painting.decorating}
        poses={poses}
        windowTools={
          <PlanWindowTools home={home} poses={poses} units={settings.units} onWalk={() => changeMode("walk")} />
        }
        onChangeFloor={changeFloor}
        onGoToRoom={goToRoom}
        onLeaveWalk={leaveWalk}
      />
      {mode === "walk" && !photo.isOpen && (
        <WalkView house={home.house} poses={poses} settings={settings} onGoToRoom={goToRoom} />
      )}
      {mode === "plan" && !photo.isOpen && <p className="plan-note">Furniture changes need a computer</p>}
      {!photo.isOpen && <FloorStack floors={floors} />}
      <DockArea
        homes={homes}
        settings={settings}
        tools={tools}
        open={panel.name}
        decorating={painting.decorating}
        notice={notice}
        isHidden={photo.isOpen}
        onGoToRoom={goToRoom}
      />
    </>
  );
}
