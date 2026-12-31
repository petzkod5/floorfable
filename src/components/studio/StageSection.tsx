import { useState } from "react";
import type { ReactNode } from "react";

import { HomeGuard } from "../crash/home-guard.ts";
import { lazyStage } from "../lazy-stage.ts";
import { useSingleKeys } from "../single-keys.ts";
import { usePointingMark } from "../use-pointing-mark.ts";
import { useDesigner } from "./design/designer-context.ts";
import type { OpenPanel } from "./dock/use-open-panel.ts";
import type { HomeParts } from "./home-parts.ts";
import { HomeStage } from "./HomeStage.tsx";
import { LoadingHome } from "./LoadingHome.tsx";
import { useFurnishing } from "./use-furnishing.ts";
import type { ViewSettings } from "./view-settings.ts";

type StageSectionProps = {
  parts: HomeParts;
  panel: OpenPanel;
  view: Pick<ViewSettings, "units" | "changeUnits" | "daylight">;
};

export function StageSection({ parts, panel, view }: StageSectionProps): ReactNode {
  const { units, changeUnits, daylight } = view;
  const { homes } = useDesigner();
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

  if (parts.opener.isArriving) {
    return (
      <section className="stage" aria-label="3D model of your home">
        <LoadingHome isLoading />
      </section>
    );
  }

  return (
    <section className="stage" aria-label={`3D model of ${home.title}`}>
      <HomeGuard key={home.id} onTryAgain={startAfresh}>
        <HomeStage
          stage={stage}
          parts={{ ...parts, homes }}
          panel={panel}
          settings={{ units, changeUnits, daylight, furnishing, hasSingleKeys }}
        />
      </HomeGuard>
    </section>
  );
}
