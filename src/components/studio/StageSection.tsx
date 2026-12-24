import { useState } from "react";
import type { ReactNode } from "react";

import type { Units } from "../../lib/plan/units.ts";
import type { SunSettings } from "../../lib/sun.ts";
import { LazyStage } from "../LazyStage.tsx";
import { EditSwitch } from "./EditSwitch.tsx";
import { FurnitureSwitch } from "./FurnitureSwitch.tsx";
import { StageBar } from "./StageBar.tsx";
import { useEditor } from "./use-editor.ts";
import type { Homes } from "./use-homes.ts";

type StageSectionProps = { homes: Homes; units: Units; sun: SunSettings | null };

export function StageSection({ homes, units, sun }: StageSectionProps): ReactNode {
  const { home, mode, changeMode } = homes;
  const [furnished, setFurnished] = useState(true);
  const { decorating, toggle } = useEditor(homes);
  const { editor } = decorating;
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
        decorating={decorating}
        onLeaveWalk={() => changeMode("model")}
      />
      <div className="stage-tools">
        <FurnitureSwitch on={furnished} onChange={setFurnished} />
        <EditSwitch on={editor !== null} onToggle={toggle} />
      </div>
      <StageBar mode={mode} units={units} editor={editor} onChange={changeMode} />
    </section>
  );
}
