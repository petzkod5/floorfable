import type { ReactNode } from "react";

import type { Quality } from "../../lib/quality.ts";
import { SettingsSection } from "../settings/SettingsSection.tsx";
import { Switch } from "../Switch.tsx";
import { chooseAmbientOcclusion, useAmbientOcclusion } from "./use-ambient-occlusion.ts";
import { chooseDepthOfField, useDepthOfField } from "./use-depth-of-field.ts";
import { chooseQuality, useQuality, useQualityChoice } from "./use-quality.ts";

const NAMES: Record<Quality, string> = { high: "High", low: "Low" };
const EXPLANATIONS: Record<Quality, string> = {
  high: "Adds soft sun shadows, reflections in floors, mirrors and dark windows, a real sky, cloth and wood textures on furniture, a glow around the sky and lamps, light in the rooms from windows and lamps on a walk, distance blur from above and smoother edges when you stand still.",
  low: "Leaves out soft shadows, reflections, the real sky, furniture textures, glow, light from windows and lamps, blur and the extra smoothing, so it runs faster.",
};

export function GraphicsSettings(): ReactNode {
  const quality = useQuality();
  const choice = useQualityChoice();
  const occlusion = useAmbientOcclusion();
  return (
    <SettingsSection title="Graphics">
      <div className="setting">
        <span>Quality</span>
        <Switch
          label="Quality"
          options={[
            { value: "auto", label: "Auto" },
            { value: "high", label: NAMES.high },
            { value: "low", label: NAMES.low },
          ]}
          value={choice ?? "auto"}
          onChange={(next) => chooseQuality(next === "auto" ? null : next)}
        />
      </div>
      <p className="setting-note" role="status">
        {choice ? EXPLANATIONS[choice] : `Suits the level to this device. Now using ${NAMES[quality]}.`}
      </p>
      <div className="setting">
        <span>Ambient occlusion</span>
        <Switch
          label="Ambient occlusion"
          options={[
            { value: "off", label: "Off" },
            { value: "low", label: "Low" },
            { value: "high", label: "High" },
          ]}
          value={occlusion}
          onChange={chooseAmbientOcclusion}
        />
      </div>
      <DepthOfField isHigh={quality === "high"} />
    </SettingsSection>
  );
}

function DepthOfField({ isHigh }: { isHigh: boolean }): ReactNode {
  const level = useDepthOfField();
  return (
    <>
      <div className="setting">
        <span>Depth of field</span>
        <Switch
          label="Depth of field"
          options={[
            { value: "off", label: "Off" },
            { value: "on", label: "On" },
          ]}
          value={level}
          onChange={chooseDepthOfField}
        />
      </div>
      <p className="setting-note">
        {isHigh
          ? "On a walk, softly blurs what's nearer or further than what you look at."
          : "On a walk, this needs High quality."}
      </p>
    </>
  );
}
