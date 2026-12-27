import type { ReactNode } from "react";

import type { Destination } from "../../stage/destination.ts";
import { SunControls } from "../../sun/SunControls.tsx";
import { DesignPanel } from "../design/DesignPanel.tsx";
import type { Home } from "../home.ts";
import type { ViewSettings } from "../view-settings.ts";
import { DockPanel } from "./DockPanel.tsx";
import { RoomsPanel } from "./RoomsPanel.tsx";
import { SettingsPanel } from "./SettingsPanel.tsx";
import type { PanelName } from "./use-open-panel.ts";

type DockPanelsProps = {
  home: Home;
  settings: ViewSettings;
  open: PanelName | null;
  onGoToRoom: (destination: Destination) => void;
};

export function DockPanels({ home, settings, open, onGoToRoom }: DockPanelsProps): ReactNode {
  const { shown, timesRestored, change } = settings.daylight;
  return (
    <>
      <DockPanel name="rooms" label="Rooms" open={open}>
        <RoomsPanel home={home} units={settings.units} onGo={onGoToRoom} />
      </DockPanel>
      {shown && (
        <DockPanel name="time" label="Time of day" open={open}>
          <h2>Time of day</h2>
          <SunControls key={timesRestored} sun={shown} onChange={change} />
        </DockPanel>
      )}
      <DockPanel name="design" label="Design with AI" open={open}>
        <DesignPanel />
      </DockPanel>
      <DockPanel name="settings" label="Settings" open={open}>
        <SettingsPanel settings={settings} />
      </DockPanel>
    </>
  );
}
