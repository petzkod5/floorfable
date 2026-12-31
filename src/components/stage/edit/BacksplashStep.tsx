import type { ReactNode } from "react";

import { pieceOn } from "../../../lib/plan/furniture/arrange.ts";
import { backsplashRun } from "../../../lib/plan/furniture/backsplash-run.ts";
import type { Backsplash } from "../../../lib/plan/furniture/backsplashes.ts";
import { BacksplashChoice } from "../../cabinets/BacksplashChoice.tsx";
import type { Carrying } from "../hand/carrying.ts";
import type { ChoosingBacksplash } from "./editing.ts";
import { Popover } from "./Popover.tsx";

type BacksplashStepProps = { choice: ChoosingBacksplash; carrying: Carrying; onClose: () => void };

export function BacksplashStep({ choice, carrying: { arranging, around }, onClose }: BacksplashStepProps): ReactNode {
  const piece = around && pieceOn(around.floor, choice.over);
  const run = piece && backsplashRun(piece, around.floor, around.walls);

  function change({ ids }: { ids: string[] }, backsplash: Backsplash | null): void {
    arranging?.onArrange({ kind: "restyle", ids, look: { backsplash } });
  }

  return (
    <Popover label="Backsplash" place={null} isAside onClose={onClose}>
      <div className="cabinet-looks">
        {run ? (
          <BacksplashChoice
            chosen={run.backsplash}
            isLow={run.isOverVanity}
            onChoose={(backsplash) => change(run, backsplash)}
          />
        ) : (
          <p>The countertop is gone</p>
        )}
      </div>
    </Popover>
  );
}
