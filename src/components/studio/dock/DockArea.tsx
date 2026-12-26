import type { ReactNode } from "react";

import type { Destination } from "../../stage/destination.ts";
import { isAsking } from "../../stage/edit/editing.ts";
import type { Decorating } from "../../stage/edit/editing.ts";
import { FurnitureMissing } from "../plan/FurnitureMissing.tsx";
import type { Homes } from "../use-homes.ts";
import type { ViewSettings } from "../view-settings.ts";
import { ViewHint } from "../ViewHint.tsx";
import { Dock } from "./Dock.tsx";
import { DockPanels } from "./DockPanels.tsx";
import { NoticeLine } from "./NoticeLine.tsx";
import type { Tool } from "./tool.ts";
import type { Notice } from "./use-notice.ts";
import type { PanelName } from "./use-open-panel.ts";

type DockAreaProps = {
  homes: Homes;
  settings: ViewSettings;
  tools: Tool[][];
  open: PanelName | null;
  decorating: Decorating;
  notice: Notice | null;
  isHidden: boolean;
  isAdding: boolean;
  has3d: boolean;
  onGoToRoom: (destination: Destination) => void;
};

export function DockArea(props: DockAreaProps): ReactNode {
  const { homes, settings, tools, open, decorating, notice, isHidden, isAdding, has3d, onGoToRoom } = props;
  const { home, mode } = homes;
  const { furnishing } = settings;
  const isSaidInPanel = mode === "plan" && open === "add";
  const isRoomForHint =
    (has3d || mode === "plan") && (open === null || open === "add") && !isAsking(decorating.choice) && notice === null;
  return (
    <div className="dock-area" hidden={isHidden}>
      <NoticeLine notice={notice} />
      {furnishing.isMissing && !isSaidInPanel && <FurnitureMissing furnishing={furnishing} />}
      <DockPanels home={home} settings={settings} open={open} onGoToRoom={onGoToRoom} />
      {isRoomForHint && (
        <ViewHint
          home={home}
          mode={mode}
          editor={decorating.editor}
          isFurnished={furnishing.isFurnished}
          isAdding={isAdding}
        />
      )}
      <Dock tools={tools} open={open} />
    </div>
  );
}
