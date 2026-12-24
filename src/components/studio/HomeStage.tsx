import type { ReactNode } from "react";

import { itemAt } from "../../lib/item-at.ts";
import { findRoof } from "../../lib/plan/roof.ts";
import type { Slab } from "../../lib/plan/roof.ts";
import { LazyStage } from "../LazyStage.tsx";
import { usePhoto } from "../stage/photo/use-photo.ts";
import { Dock } from "./dock/Dock.tsx";
import { DockPanels } from "./dock/DockPanels.tsx";
import { studioTools } from "./dock/studio-tools.ts";
import { useOpenPanel } from "./dock/use-open-panel.ts";
import { useShortcuts } from "./dock/use-shortcuts.ts";
import { FloorSwitch } from "./FloorSwitch.tsx";
import type { Homes } from "./use-homes.ts";
import { usePainting } from "./use-painting.ts";
import type { ViewSettings } from "./view-settings.ts";
import { ViewHint } from "./ViewHint.tsx";

export function HomeStage({ homes, settings }: { homes: Homes; settings: ViewSettings }): ReactNode {
  const { home, mode, destination, changeMode, changeFloor } = homes;
  const panel = useOpenPanel();
  const painting = usePainting(homes, panel.close);
  const photo = usePhoto(() => roofOver(homes));
  const tools = studioTools({ homes, settings, panel, painting, photo });
  const { editor, choice } = painting.decorating;
  useShortcuts(photo.isOpen || choice?.step === "wheel" ? [] : tools.flat());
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
        onChangeFloor={changeFloor}
        onLeaveWalk={() => changeMode("model")}
      />
      <FloorSwitch home={home} walking={mode === "walk"} onChange={changeFloor} />
      <div className="dock-area" hidden={photo.isOpen}>
        <DockPanels homes={homes} settings={settings} panel={panel} />
        {panel.name === null && choice === null && (
          <ViewHint mode={mode} editor={editor} isOutside={home.shown === null} />
        )}
        <Dock tools={tools} open={panel.name} />
      </div>
    </>
  );
}

function roofOver({ home, mode }: Homes): Slab[] {
  return mode === "walk" || home.shown === null ? [] : findRoof(itemAt(home.house.levels, home.shown).plan);
}
