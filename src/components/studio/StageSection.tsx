import { useState } from "react";
import type { ReactNode } from "react";

import { HomeGuard } from "../crash/home-guard.ts";
import { lazyStage } from "../lazy-stage.ts";
import { useSingleKeys } from "../single-keys.ts";
import { usePointingMark } from "../use-pointing-mark.ts";
import { useDesigner } from "./design/designer-context.ts";
import type { OpenPanel } from "./dock/use-open-panel.ts";
import { HomeStage } from "./HomeStage.tsx";
import { LoadingHome } from "./LoadingHome.tsx";
import type { HomeMenuControl } from "./menu/use-home-menu.ts";
import { useFurnishing } from "./use-furnishing.ts";
import type { ViewSettings } from "./view-settings.ts";

type StageSectionProps = { panel: OpenPanel; menu: HomeMenuControl; isArriving: boolean } & Pick<
  ViewSettings,
  "units" | "changeUnits" | "daylight"
>;

export function StageSection(props: StageSectionProps): ReactNode {
  const { panel, menu, units, changeUnits, daylight, isArriving } = props;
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

  if (isArriving) {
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
          homes={homes}
          panel={panel}
          menu={menu}
          settings={{ units, changeUnits, daylight, furnishing, hasSingleKeys }}
        />
      </HomeGuard>
    </section>
  );
}
