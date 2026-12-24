import type { ReactNode } from "react";

import { SunControls } from "../../sun/SunControls.tsx";
import type { Homes } from "../use-homes.ts";
import type { ViewSettings } from "../view-settings.ts";
import { DockPanel } from "./DockPanel.tsx";
import { RoomsPanel } from "./RoomsPanel.tsx";
import { SettingsPanel } from "./SettingsPanel.tsx";
import type { OpenPanel } from "./use-open-panel.ts";

type DockPanelsProps = { homes: Homes; settings: ViewSettings; panel: OpenPanel };

export function DockPanels({ homes, settings, panel }: DockPanelsProps): ReactNode {
  const { shown, timesRestored, change } = settings.daylight;
  const open = panel.name;
  return (
    <>
      <DockPanel name="rooms" label="Rooms" open={open}>
        <RoomsPanel
          home={homes.home}
          units={settings.units}
          onGo={(destination) => {
            panel.close();
            homes.goToRoom(destination);
          }}
        />
      </DockPanel>
      {shown && (
        <DockPanel name="time" label="Time of day" open={open}>
          <SunControls key={timesRestored} sun={shown} onChange={change} />
        </DockPanel>
      )}
      <DockPanel name="settings" label="Settings" open={open}>
        <SettingsPanel settings={settings} />
      </DockPanel>
    </>
  );
}
