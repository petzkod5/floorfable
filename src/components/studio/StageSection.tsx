import { useState } from "react";
import type { ReactNode } from "react";

import { HomeGuard } from "../crash/home-guard.ts";
import { lazyStage } from "../lazy-stage.ts";
import { useSingleKeys } from "../single-keys.ts";
import { usePointingMark } from "../use-pointing-mark.ts";
import { useDesigner } from "./design/designer-context.ts";
import type { OpenPanel } from "./dock/use-open-panel.ts";
import { HomeStage } from "./HomeStage.tsx";
import type { HomeMenuControl } from "./menu/use-home-menu.ts";
import { useFurnishing } from "./use-furnishing.ts";
import type { ViewSettings } from "./view-settings.ts";

type StageSectionProps = { panel: OpenPanel; menu: HomeMenuControl } & Pick<
  ViewSettings,
  "units" | "changeUnits" | "daylight"
>;

export function StageSection({ panel, menu, units, changeUnits, daylight }: StageSectionProps): ReactNode {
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

  return (
    <section className="stage" aria-label={`3D model of ${home.title}`}>
      <HomeGuard key={home.id} onTryAgain={startAfresh}>
        <HomeStage
          stage={stage}
          homes={homes}
          panel={panel}
          menu={menu}
          settings={{ units, changeUnits, daylight, furnishing, hasSingleKeys }}
        />
      </HomeGuard>
    </section>
  );
}
