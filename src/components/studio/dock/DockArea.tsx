import type { ReactNode } from "react";

import { isAsking } from "../../stage/edit/editing.ts";
import { AssistantVoice } from "../assistant/AssistantVoice.tsx";
import type { Assistant } from "../assistant/use-assistant.ts";
import { Bench } from "../bench/Bench.tsx";
import { FurnitureMissing } from "../plan/FurnitureMissing.tsx";
import type { StudioParts } from "../studio-parts.ts";
import { useIsCompact } from "../use-is-compact.ts";
import { ViewHint } from "../ViewHint.tsx";
import { WalkHud } from "../walk/WalkHud.tsx";
import { Dock } from "./Dock.tsx";
import { DockPanels } from "./DockPanels.tsx";
import { NoticeLine } from "./NoticeLine.tsx";
import type { Notice } from "./use-notice.ts";

type DockAreaProps = {
  studio: StudioParts;
  notice: Notice | null;
  assistant: Assistant;
  isHidden: boolean;
  isAdding: boolean;
  onPieceBox: (box: HTMLElement | null) => void;
};

export function DockArea(props: DockAreaProps): ReactNode {
  const { studio, notice, assistant, isHidden, isAdding, onPieceBox } = props;
  const { homes, settings, panel, decorating } = studio;
  const { home, mode } = homes;
  const { furnishing } = settings;
  const isCompact = useIsCompact();
  const isSaidInPanel = mode !== "model" && panel.name === "add";
  const mayHint = notice === null && !isAsking(decorating.choice) && isRoomForHint(props);
  return (
    <div className="dock-area" hidden={isHidden}>
      <NoticeLine notice={notice} />
      {furnishing.isMissing && !isSaidInPanel && <FurnitureMissing furnishing={furnishing} />}
      <DockPanels studio={studio} assistant={assistant} />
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
      {mode === "walk" && studio.has3d ? (
        <WalkHud studio={studio} />
      ) : (
        <>
          {!isCompact && <Bench studio={studio} onPieceBox={onPieceBox} />}
          <Dock studio={studio} />
        </>
      )}
    </div>
  );
}

function isRoomForHint({ studio, isAdding }: DockAreaProps): boolean {
  const { homes, panel, has3d } = studio;
  const { name: open } = panel;
  if (homes.mode === "plan") {
    return open === null || open === "add";
  }
  return has3d && open === null && !(homes.mode === "walk" && isAdding);
}
