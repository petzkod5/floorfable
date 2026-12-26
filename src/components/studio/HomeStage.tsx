import type { ReactNode } from "react";

import { useSession } from "../account/use-session.ts";
import type { Destination } from "../stage/destination.ts";
import { usePhoto } from "../stage/photo/use-photo.ts";
import { BesideStage } from "./BesideStage.tsx";
import { DockArea } from "./dock/DockArea.tsx";
import { studioTools } from "./dock/studio-tools.ts";
import { useNotice } from "./dock/use-notice.ts";
import type { OpenPanel } from "./dock/use-open-panel.ts";
import { useShortcuts } from "./dock/use-shortcuts.ts";
import { photoSubject } from "./photo-subject.ts";
import { useArranging } from "./plan/use-arranging.ts";
import { roofsOver } from "./roofs-over.ts";
import { StudioStage } from "./StudioStage.tsx";
import type { Homes } from "./use-homes.ts";
import { usePainting } from "./use-painting.ts";
import type { ViewSettings } from "./view-settings.ts";

type HomeStageProps = { homes: Homes; panel: OpenPanel; settings: ViewSettings };

export function HomeStage({ homes, panel, settings }: HomeStageProps): ReactNode {
  const painting = usePainting(homes, panel);
  const { userId } = useSession();
  const photo = usePhoto(
    () => roofsOver(homes),
    () => photoSubject(homes, userId),
  );
  const { notice, say } = useNotice();
  const { arranging, adding } = useArranging({ homes, panel, settings, isPhotoOpen: photo.isOpen, say });
  const { tools, floors } = studioTools({ homes, settings, panel, painting, photo, say });
  const isPicking = panel.name === "add" && adding.swapping === null;
  const isAdding = homes.mode === "plan" && (isPicking || Boolean(arranging?.coming));
  const isBusy = photo.isOpen || painting.decorating.choice?.step === "wheel";
  useShortcuts(isBusy ? [] : [...tools.flat(), floors.up, floors.down]);

  function goToRoom(next: Destination): void {
    panel.close();
    painting.stopChoosing();
    homes.goToRoom(next);
  }

  return (
    <>
      <StudioStage
        homes={homes}
        settings={settings}
        photo={photo}
        decorating={painting.decorating}
        arranging={arranging}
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
        onGoToRoom={goToRoom}
      />
    </>
  );
}
