import type { ReactNode } from "react";

import type { Quality } from "../../lib/quality.ts";
import { SettingsSection } from "../settings/SettingsSection.tsx";
import { Switch } from "../Switch.tsx";
import { chooseAmbientOcclusion, useAmbientOcclusion } from "./use-ambient-occlusion.ts";
import { chooseQuality, useQuality, useQualityChoice } from "./use-quality.ts";

const NAMES: Record<Quality, string> = { high: "High", low: "Low" };
const EXPLANATIONS: Record<Quality, string> = {
  high: "Adds floor reflections, a real sky, window glow and distance blur.",
  low: "Leaves out reflections, the real sky, glow and blur, so it runs faster.",
};

export function GraphicsSettings(): ReactNode {
  const quality = useQuality();
  const choice = useQualityChoice();
  const occlusion = useAmbientOcclusion();
  return (
    <SettingsSection title="Graphics">
      <div className="quality">
        <span>Quality</span>
        <Switch
          label="Quality"
          options={[
            { value: "auto", label: "Auto" },
            { value: "high", label: NAMES.high },
            { value: "low", label: NAMES.low },
          ]}
          value={choice ?? "auto"}
          isSmall
          onChange={(next) => chooseQuality(next === "auto" ? null : next)}
        />
      </div>
      <p className="quality-note" role="status">
        {choice ? EXPLANATIONS[choice] : `Suits the level to this device. Now using ${NAMES[quality]}.`}
      </p>
      <div className="quality">
        <span>Ambient occlusion</span>
        <Switch
          label="Ambient occlusion"
          options={[
            { value: "off", label: "Off" },
            { value: "low", label: "Low" },
            { value: "high", label: "High" },
          ]}
          value={occlusion}
          isSmall
          onChange={chooseAmbientOcclusion}
        />
      </div>
    </SettingsSection>
  );
}
