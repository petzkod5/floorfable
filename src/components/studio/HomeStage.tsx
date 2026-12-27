import type { ReactNode } from "react";

import type { LazyStage } from "../lazy-stage.ts";
import type { Destination } from "../stage/destination.ts";
import { useAssistant } from "./assistant/use-assistant.ts";
import { BesideStage } from "./BesideStage.tsx";
import { DockArea } from "./dock/DockArea.tsx";
import { studioTools } from "./dock/studio-tools.ts";
import { useNotice } from "./dock/use-notice.ts";
import type { OpenPanel } from "./dock/use-open-panel.ts";
import { useShortcuts } from "./dock/use-shortcuts.ts";
import type { HomeMenuControl } from "./menu/use-home-menu.ts";
import { useAdding } from "./plan/use-adding.ts";
import type { Saving } from "./saving/use-saving.ts";
import { StudioStage } from "./StudioStage.tsx";
import type { FableOpener } from "./use-fable-opener.ts";
import { useHomePhoto } from "./use-home-photo.ts";
import type { Homes } from "./use-homes.ts";
import { useLook } from "./use-look.ts";
import { usePainting } from "./use-painting.ts";
import type { Painting } from "./use-painting.ts";
import { useViewMoves } from "./view-pad/use-view-moves.ts";
import type { ViewSettings } from "./view-settings.ts";

export type HomeStageProps = {
  stage: LazyStage;
  homes: Homes;
  panel: OpenPanel;
  menu: HomeMenuControl;
  saving: Saving;
  opener: FableOpener;
  settings: ViewSettings;
};

type GoingParts = Pick<HomeStageProps, "homes" | "panel"> & { painting: Painting; has3d: boolean };

export function HomeStage({ stage, homes: real, panel, menu, settings, ...kept }: HomeStageProps): ReactNode {
  const { homes, graphics, has3d, stay } = useLook(real, menu);
  const painting = usePainting(homes, panel);
  const photo = useHomePhoto(homes, stay);
  const { notice, say } = useNotice();
  const { arranging, adding, isAdding, furnitureWindow } = useAdding({ homes, panel, painting, settings, photo, say });
  const { tools, floors } = studioTools({ homes, settings, panel, painting, photo, graphics, arranging, say });
  const isBusy = photo.isOpen || painting.decorating.choice?.step === "wheel";
  const { turns, moves } = useViewMoves(homes.mode, has3d);
  const assistant = useAssistant({ homes, painting, has3d, settings, panel, say, ...kept });
  useShortcuts(isBusy ? [] : [...tools.flat(), floors.up, floors.down, ...moves]);

  const goToRoom = roomGoer({ homes, panel, painting, has3d });

  return (
    <>
      <StudioStage
        stage={stage}
        homes={homes}
        settings={settings}
        graphics={graphics}
        photo={photo}
        decorating={painting.decorating}
        arranging={arranging}
        furnitureWindow={furnitureWindow}
        turns={turns}
        onSay={say}
        onGoToRoom={goToRoom}
      />
      {!photo.isOpen && (
        <BesideStage
          homes={homes}
          settings={settings}
          floors={floors}
          panel={panel}
          arranging={arranging}
          adding={adding}
          has3d={has3d}
          coloring={{ decorating: painting.decorating, say }}
          moves={moves}
          onGoToRoom={goToRoom}
        />
      )}
      <DockArea
        homes={homes}
        settings={settings}
        tools={tools}
        open={panel.name}
        decorating={painting.decorating}
        notice={notice}
        isHidden={photo.isOpen}
        isAdding={isAdding}
        has3d={has3d}
        assistant={assistant}
        onGoToRoom={goToRoom}
      />
    </>
  );
}

function roomGoer({ homes, panel, painting, has3d }: GoingParts): (next: Destination) => void {
  return (next) => {
    panel.close();
    painting.stopChoosing();
    homes.goToRoom(next, has3d ? "walk" : "plan");
  };
}
