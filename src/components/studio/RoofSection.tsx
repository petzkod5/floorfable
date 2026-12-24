import type { ReactNode } from "react";

import { USUAL_ROOF } from "../../lib/house/roof-plan.ts";
import type { RoofPlan, RoofShape } from "../../lib/house/roof-plan.ts";
import { Switch } from "../Switch.tsx";

type RoofSectionProps = { roof: RoofPlan | null; onChange: (roof: RoofPlan) => void };
type Ridge = NonNullable<RoofPlan["ridge"]> | "auto";

const SHAPES: { value: RoofShape; label: string }[] = [
  { value: "gable", label: "Gable" },
  { value: "hip", label: "Hip" },
  { value: "flat", label: "Flat" },
];
const RIDGE_CHOICES: { value: Ridge; label: string }[] = [
  { value: "auto", label: "Longest side" },
  { value: "across", label: "Side to side" },
  { value: "down", label: "Front to back" },
];

export function RoofSection({ roof, onChange }: RoofSectionProps): ReactNode {
  const shown = roof ?? USUAL_ROOF;
  return (
    <section className="roof-choices">
      <h2>Roof</h2>
      <Switch
        label="Roof shape"
        isSmall
        options={SHAPES}
        value={shown.shape}
        onChange={(shape) => onChange({ ...shown, shape })}
      />
      {shown.shape === "gable" && (
        <Switch
          label="Which way the ridge runs"
          isSmall
          options={RIDGE_CHOICES}
          value={shown.ridge ?? "auto"}
          onChange={(ridge) => onChange({ ...shown, ridge: ridge === "auto" ? null : ridge })}
        />
      )}
      <p>
        {roof === null
          ? "The document didn't show the roof, so this is a guess. Choose Outside to see it."
          : "Choose Outside to see it."}
      </p>
    </section>
  );
}
