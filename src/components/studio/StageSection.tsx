import { useState } from "react";
import type { ReactNode } from "react";

import { HomeGuard } from "../crash/home-guard.ts";
import { lazyStage } from "../lazy-stage.ts";
import { useSingleKeys } from "../single-keys.ts";
import { usePointingMark } from "../use-pointing-mark.ts";
import type { OpenPanel } from "./dock/use-open-panel.ts";
import { HomeStage } from "./HomeStage.tsx";
import { useFurnishing } from "./use-furnishing.ts";
import type { Homes } from "./use-homes.ts";
import type { ViewSettings } from "./view-settings.ts";

type StageSectionProps = { homes: Homes; panel: OpenPanel } & Pick<ViewSettings, "units" | "changeUnits" | "daylight">;

export function StageSection({ homes, panel, units, changeUnits, daylight }: StageSectionProps): ReactNode {
  const furnishing = useFurnishing();
  const [stage, setStage] = useState(lazyStage);
  const hasSingleKeys = useSingleKeys();
  usePointingMark();
  const { home } = homes;

  function startAfresh(): void {
    setStage(lazyStage());
    panel.close();
    homes.changeMode("model");
  }

  return (
    <section className="stage" aria-label={`3D model of ${home.title}`}>
      <HomeGuard key={home.id} onTryAgain={startAfresh}>
        <HomeStage
          stage={stage}
          homes={homes}
          panel={panel}
          settings={{ units, changeUnits, daylight, furnishing, hasSingleKeys }}
        />
      </HomeGuard>
    </section>
  );
}
