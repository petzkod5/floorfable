import type { ReactNode } from "react";

import { DockPanel } from "../dock/DockPanel.tsx";
import type { StudioParts } from "../studio-parts.ts";
import { FindField } from "./FindField.tsx";
import { FoundList } from "./FoundList.tsx";
import { ToolGroups } from "./ToolGroups.tsx";
import { useFinding } from "./use-finding.ts";

export function ToolsPanel({ studio }: { studio: StudioParts }): ReactNode {
  const { panel, toolbox } = studio;
  const { name, close } = panel;
  const finding = useFinding(studio);
  const { query } = finding;
  return (
    <DockPanel name="tools" label="Tools" open={name}>
      <FindField finding={finding} />
      {query === "" ? <ToolGroups toolbox={toolbox} query="" onUse={close} /> : <FoundList finding={finding} />}
    </DockPanel>
  );
}
