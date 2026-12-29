import { useMemo, useState } from "react";
import type { ReactNode } from "react";

import type { LazyStage } from "../lazy-stage.ts";
import { PieceSlotContext } from "../stage/plan/piece-slot.ts";
import type { PieceOnPlan } from "../stage/plan/piece-slot.ts";
import { useIsBenchShown } from "./bench/bench-place.ts";
import { PieceFacts } from "./bench/PieceFacts.tsx";
import { BesideStage } from "./BesideStage.tsx";
import { DockArea } from "./dock/DockArea.tsx";
import type { OpenPanel } from "./dock/use-open-panel.ts";
import type { HomeParts } from "./home-parts.ts";
import { StudioStage } from "./StudioStage.tsx";
import { useStudioParts } from "./use-studio-parts.ts";
import type { ViewSettings } from "./view-settings.ts";

type HomeStageProps = { stage: LazyStage; parts: HomeParts; panel: OpenPanel; settings: ViewSettings };

export function HomeStage({ stage: Stage, parts, panel, settings }: HomeStageProps): ReactNode {
  const { studio, stage, notice, assistant, isAdding } = useStudioParts({ parts, panel, settings });
  const [pieceBox, setPieceBox] = useState<HTMLElement | null>(null);
  const isBenchShown = useIsBenchShown() && studio.homes.mode === "plan";
  const slot = useMemo(() => (isBenchShown ? { box: pieceBox, renderFacts } : null), [isBenchShown, pieceBox]);
  const { isOpen: isPhotoOpen } = stage.photo;

  return (
    <PieceSlotContext value={slot}>
      <StudioStage stage={Stage} studio={studio} parts={stage} />
      {!isPhotoOpen && <BesideStage studio={studio} />}
      <DockArea
        studio={studio}
        notice={notice}
        assistant={assistant}
        isHidden={isPhotoOpen}
        isAdding={isAdding}
        onPieceBox={setPieceBox}
      />
    </PieceSlotContext>
  );
}

function renderFacts({ piece, on, arranging }: PieceOnPlan): ReactNode {
  return <PieceFacts key={piece.id} piece={piece} on={on} arranging={arranging} />;
}
