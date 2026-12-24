import { useState } from "react";
import type { ReactNode } from "react";

import { HomeStage } from "./HomeStage.tsx";
import type { Homes } from "./use-homes.ts";
import type { ViewSettings } from "./view-settings.ts";

type StageSectionProps = { homes: Homes } & Pick<ViewSettings, "units" | "changeUnits" | "daylight">;

export function StageSection({ homes, units, changeUnits, daylight }: StageSectionProps): ReactNode {
  const [isFurnished, setIsFurnished] = useState(true);
  const { home } = homes;
  return (
    <section className="stage" aria-label={`3D model of ${home.title}`}>
      <HomeStage
        key={home.id}
        homes={homes}
        settings={{ units, changeUnits, daylight, isFurnished, changeFurnished: setIsFurnished }}
      />
    </section>
  );
}
