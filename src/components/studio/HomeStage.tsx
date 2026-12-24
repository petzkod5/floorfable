import type { ReactNode } from "react";

import { LazyStage } from "../LazyStage.tsx";
import type { Destination } from "../stage/destination.ts";
import { usePhoto } from "../stage/photo/use-photo.ts";
import { Dock } from "./dock/Dock.tsx";
import { DockPanels } from "./dock/DockPanels.tsx";
import { FloorStack } from "./dock/FloorStack.tsx";
import { studioTools } from "./dock/studio-tools.ts";
import { useOpenPanel } from "./dock/use-open-panel.ts";
import { useShortcuts } from "./dock/use-shortcuts.ts";
import { roofOver } from "./roof-over.ts";
import type { Homes } from "./use-homes.ts";
import { usePainting } from "./use-painting.ts";
import type { ViewSettings } from "./view-settings.ts";
import { ViewHint } from "./ViewHint.tsx";
import { WalkView } from "./walk/WalkView.tsx";

export function HomeStage({ homes, settings }: { homes: Homes; settings: ViewSettings }): ReactNode {
  const { home, mode, destination, poses, changeMode, changeFloor } = homes;
  const panel = useOpenPanel();
  const painting = usePainting(homes, panel.close);
  const photo = usePhoto(() => roofOver(homes));
  const { tools, floors } = studioTools({ homes, settings, panel, painting, photo });
  const { editor, choice } = painting.decorating;
  useShortcuts(photo.isOpen || choice?.step === "wheel" ? [] : [...tools.flat(), floors.up, floors.down]);

  function goToRoom(next: Destination): void {
    panel.close();
    painting.stopChoosing();
    homes.goToRoom(next);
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
        onChangeFloor={changeFloor}
        onGoToRoom={goToRoom}
        onLeaveWalk={() => changeMode("model")}
      />
      {mode === "walk" && !photo.isOpen && (
        <WalkView house={home.house} poses={poses} settings={settings} onGoToRoom={goToRoom} />
      )}
      {!photo.isOpen && <FloorStack floors={floors} />}
      <div className="dock-area" hidden={photo.isOpen}>
        <DockPanels home={home} settings={settings} open={panel.name} onGoToRoom={goToRoom} />
        {panel.name === null && choice === null && (
          <ViewHint mode={mode} editor={editor} isOutside={home.shown === null} />
        )}
        <Dock tools={tools} open={panel.name} />
      </div>
    </>
  );
}
