import type { ReactNode } from "react";

import { ROOF_SHAPES, USUAL_ROOF } from "../../../lib/house/roof-plan.ts";
import type { RoofPlan } from "../../../lib/house/roof-plan.ts";
import { Switch } from "../../Switch.tsx";
import { ROOF_NAMES } from "./describe-roof.ts";

type RoofViewProps = { roof: RoofPlan | null; onChange: (roof: RoofPlan) => void };
type Ridge = NonNullable<RoofPlan["ridge"]> | "auto";

const SHAPES = ROOF_SHAPES.map((shape) => ({ value: shape, label: ROOF_NAMES[shape] }));
const RIDGE_CHOICES: { value: Ridge; label: string }[] = [
  { value: "auto", label: "Longest side" },
  { value: "across", label: "Side to side" },
  { value: "down", label: "Front to back" },
];

const USUAL_PITCHES = [4, 6, 8, 12];

export function RoofView({ roof, onChange }: RoofViewProps): ReactNode {
  const shown = roof ?? USUAL_ROOF;
  return (
    <div className="roof-choices">
      <Switch
        label="Roof shape"
        options={SHAPES}
        value={shown.shape}
        onChange={(shape) => onChange({ ...shown, shape })}
      />
      {shown.shape === "gable" && (
        <Switch
          label="Which way the ridge runs"
          options={RIDGE_CHOICES}
          value={shown.ridge ?? "auto"}
          onChange={(ridge) => onChange({ ...shown, ridge: ridge === "auto" ? null : ridge })}
        />
      )}
      {shown.shape !== "flat" && (
        <Switch
          label="How steep the roof is"
          options={pitchChoices(shown.pitch)}
          value={String(shown.pitch)}
          onChange={(pitch) => onChange({ ...shown, pitch: Number(pitch) })}
        />
      )}
      <p>
        {roof === null
          ? "The document didn't show the roof, so this is a guess. Choose Outside to see it."
          : "Choose Outside to see it."}
      </p>
    </div>
  );
}

function pitchChoices(current: number): { value: string; label: string }[] {
  const pitches = [...new Set([...USUAL_PITCHES, current])].toSorted((first, second) => first - second);
  return pitches.map((pitch) => ({ value: String(pitch), label: `${pitch}:12` }));
}
