import type { ReactNode } from "react";

import type { LazyStage } from "../lazy-stage.ts";
import type { Destination } from "../stage/destination.ts";
import { BesideStage } from "./BesideStage.tsx";
import { DockArea } from "./dock/DockArea.tsx";
import { studioTools } from "./dock/studio-tools.ts";
import { useNotice } from "./dock/use-notice.ts";
import type { OpenPanel } from "./dock/use-open-panel.ts";
import { useShortcuts } from "./dock/use-shortcuts.ts";
import { useArranging } from "./plan/use-arranging.ts";
import { StudioStage } from "./StudioStage.tsx";
import { useGraphics } from "./use-graphics.ts";
import { useHomePhoto } from "./use-home-photo.ts";
import type { Homes } from "./use-homes.ts";
import { usePainting } from "./use-painting.ts";
import { useViewMoves } from "./view-pad/use-view-moves.ts";
import type { ViewSettings } from "./view-settings.ts";

type HomeStageProps = { stage: LazyStage; homes: Homes; panel: OpenPanel; settings: ViewSettings };

export function HomeStage({ stage, homes, panel, settings }: HomeStageProps): ReactNode {
  const painting = usePainting(homes, panel);
  const photo = useHomePhoto(homes);
  const graphics = useGraphics(homes);
  const has3d = graphics.trouble === null;
  const { notice, say } = useNotice();
  const { arranging, adding } = useArranging({ homes, panel, settings, isPhotoOpen: photo.isOpen, say });
  const { tools, floors } = studioTools({ homes, settings, panel, painting, photo, graphics, say });
  const isPicking = panel.name === "add" && adding.swapping === null;
  const isAdding = homes.mode === "plan" && (isPicking || Boolean(arranging?.coming));
  const isBusy = photo.isOpen || painting.decorating.choice?.step === "wheel";
  const { turns, moves } = useViewMoves(homes.mode, has3d);
  useShortcuts(isBusy ? [] : [...tools.flat(), floors.up, floors.down, ...moves]);

  function goToRoom(next: Destination): void {
    panel.close();
    painting.stopChoosing();
    homes.goToRoom(next, has3d ? "walk" : "plan");
  }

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
        turns={turns}
        onGoToRoom={goToRoom}
      />
      {!photo.isOpen && (
        <BesideStage
          homes={homes}
          settings={settings}
          floors={floors}
          open={panel.name}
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
        onGoToRoom={goToRoom}
      />
    </>
  );
}
