import { useState } from "react";
import type { ReactNode } from "react";

import type { Units } from "../../lib/plan/units.ts";
import type { SunSettings } from "../../lib/sun.ts";
import { LazyStage } from "../LazyStage.tsx";
import type { ViewMode } from "../stage/view-mode.ts";
import type { Home } from "./home.ts";
import { StageBar } from "./StageBar.tsx";

type StageSectionProps = {
  home: Home;
  mode: ViewMode;
  units: Units;
  sun: SunSettings | null;
  onChangeMode: (mode: ViewMode) => void;
};

export function StageSection({ home, mode, units, sun, onChangeMode }: StageSectionProps): ReactNode {
  const [furnished, setFurnished] = useState(true);
  return (
    <section className="stage" aria-label={`3D model of ${home.title}`}>
      <LazyStage
        key={home.src}
        plan={home.plan}
        arrangement={home.arrangement}
        mode={mode}
        units={units}
        sun={sun}
        furnished={furnished}
        canTakePhotos
        onLeaveWalk={() => onChangeMode("model")}
      />
      <StageBar mode={mode} units={units} furnished={furnished} onChange={onChangeMode} onFurnish={setFurnished} />
    </section>
  );
}
