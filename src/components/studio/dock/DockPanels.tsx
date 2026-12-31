import type { ReactNode } from "react";

import { AssistantPanel } from "../assistant/AssistantPanel.tsx";
import type { Assistant } from "../assistant/use-assistant.ts";
import { ToolsPanel } from "../bench/ToolsPanel.tsx";
import { DesignPanel } from "../design/DesignPanel.tsx";
import { RoofView } from "../menu/RoofView.tsx";
import type { StudioParts } from "../studio-parts.ts";
import { DockPanel } from "./DockPanel.tsx";
import { RoomsPanel } from "./RoomsPanel.tsx";
import { SettingsPanel } from "./SettingsPanel.tsx";
import { SunPanel } from "./SunPanel.tsx";

type DockPanelsProps = { studio: StudioParts; assistant: Assistant };

export function DockPanels({ studio, assistant }: DockPanelsProps): ReactNode {
  const { homes, settings, panel, goToRoom } = studio;
  const { name: open } = panel;
  const { home, changeRoof } = homes;
  return (
    <>
      {open === "tools" && <ToolsPanel studio={studio} />}
      <DockPanel name="rooms" label="Rooms" open={open}>
        <RoomsPanel home={home} units={settings.units} onGo={goToRoom} />
      </DockPanel>
      <DockPanel name="roof" label="Roof" open={open}>
        <h2>Roof</h2>
        <RoofView roof={home.roof} onChange={changeRoof} />
      </DockPanel>
      <DockPanel name="time" label="Sunlight" open={open}>
        <SunPanel daylight={settings.daylight} />
      </DockPanel>
      <DockPanel name="design" label="Design with AI" open={open}>
        <DesignPanel />
      </DockPanel>
      <DockPanel name="settings" label="Settings" open={open}>
        <SettingsPanel settings={settings} />
      </DockPanel>
      <DockPanel name="assistant" label="Assistant" open={open}>
        <AssistantPanel assistant={assistant} isOpen={open === "assistant"} />
      </DockPanel>
    </>
  );
}
