import type { ReactNode } from "react";

import type { Destination } from "../../stage/destination.ts";
import { isAsking } from "../../stage/edit/editing.ts";
import type { Decorating } from "../../stage/edit/editing.ts";
import { AssistantPanel } from "../assistant/AssistantPanel.tsx";
import { AssistantVoice } from "../assistant/AssistantVoice.tsx";
import type { Assistant } from "../assistant/use-assistant.ts";
import { FurnitureMissing } from "../plan/FurnitureMissing.tsx";
import type { Homes } from "../use-homes.ts";
import type { ViewSettings } from "../view-settings.ts";
import { ViewHint } from "../ViewHint.tsx";
import { Dock } from "./Dock.tsx";
import { DockPanel } from "./DockPanel.tsx";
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
  assistant: Assistant;
  onGoToRoom: (destination: Destination) => void;
};

export function DockArea(props: DockAreaProps): ReactNode {
  const { homes, settings, tools, open, decorating, notice, isHidden, isAdding, assistant, onGoToRoom } = props;
  const { home, mode } = homes;
  const { furnishing } = settings;
  const isSaidInPanel = mode !== "model" && open === "add";
  const mayHint = notice === null && !isAsking(decorating.choice) && isRoomForHint(props);
  return (
    <div className="dock-area" hidden={isHidden}>
      <NoticeLine notice={notice} />
      {furnishing.isMissing && !isSaidInPanel && <FurnitureMissing furnishing={furnishing} />}
      <DockPanels home={home} settings={settings} open={open} onGoToRoom={onGoToRoom} />
      <DockPanel name="assistant" label="Assistant" open={open}>
        <AssistantPanel assistant={assistant} isOpen={open === "assistant"} />
      </DockPanel>
      <AssistantVoice said={assistant.state.said} />
      {mayHint && (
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

function isRoomForHint({ homes: { mode }, open, isAdding, has3d }: DockAreaProps): boolean {
  if (mode === "plan") {
    return open === null || open === "add";
  }
  return has3d && (open === null || open === "add") && !(mode === "walk" && (isAdding || open === "add"));
}
