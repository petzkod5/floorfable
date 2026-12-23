import { useState } from "react";
import type { ReactNode } from "react";

import type { Units } from "../../lib/plan/units.ts";
import type { SunSettings } from "../../lib/sun.ts";
import { LazyStage } from "../LazyStage.tsx";
import { FurnitureSwitch } from "./FurnitureSwitch.tsx";
import { PaintSwitch } from "./PaintSwitch.tsx";
import { PaintTray } from "./PaintTray.tsx";
import { StageBar } from "./StageBar.tsx";
import type { Homes } from "./use-homes.ts";
import { usePaint } from "./use-paint.ts";

type HomeStageProps = { homes: Homes; units: Units; sun: SunSettings | null };

export function HomeStage({ homes, units, sun }: HomeStageProps): ReactNode {
  const { home, mode, changeMode } = homes;
  const [furnished, setFurnished] = useState(true);
  const { isPainting, color, decorating, canUndo, toggle, pick, undo } = usePaint(homes);
  return (
    <section className="stage" aria-label={`3D model of ${home.title}`}>
      <LazyStage
        key={home.src}
        plan={home.plan}
        mode={mode}
        units={units}
        sun={sun}
        furnished={furnished}
        canTakePhotos
        decorating={decorating}
        onLeaveWalk={() => changeMode("model")}
      />
      <div className="stage-tools">
        <FurnitureSwitch on={furnished} onChange={setFurnished} />
        <PaintSwitch on={isPainting} onToggle={toggle} />
        {isPainting && <PaintTray color={color} canUndo={canUndo} onPick={pick} onUndo={undo} />}
      </div>
      <StageBar mode={mode} units={units} isPainting={isPainting} onChange={changeMode} />
    </section>
  );
}
