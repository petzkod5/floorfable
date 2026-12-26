import type { ReactNode } from "react";

import { pitchesToChoose, ROOF_SHAPES, USUAL_ROOF, withPitch } from "../../../lib/house/roof-plan.ts";
import type { RoofPlan } from "../../../lib/house/roof-plan.ts";
import { Switch } from "../../Switch.tsx";
import { describePitch, ROOF_NAMES, roundPitch } from "./describe-roof.ts";

type RoofViewProps = { roof: RoofPlan | null; onChange: (roof: RoofPlan) => void };
type Ridge = NonNullable<RoofPlan["ridge"]> | "auto";

const SHAPES = ROOF_SHAPES.map((shape) => ({ value: shape, label: ROOF_NAMES[shape] }));
const RIDGE_CHOICES: { value: Ridge; label: string }[] = [
  { value: "auto", label: "Auto" },
  { value: "across", label: "Side to side" },
  { value: "down", label: "Front to back" },
];

export function RoofView({ roof, onChange }: RoofViewProps): ReactNode {
  const shown = roof ?? USUAL_ROOF;
  return (
    <div className="roof-choices">
      <div className="setting">
        <span>Shape</span>
        <Switch
          label="Shape"
          options={SHAPES}
          value={shown.shape}
          onChange={(shape) => onChange({ ...shown, shape })}
        />
      </div>
      {shown.shape === "gable" && (
        <div className="setting">
          <span>Ridge</span>
          <Switch
            label="Ridge"
            options={RIDGE_CHOICES}
            value={shown.ridge ?? "auto"}
            onChange={(ridge) => onChange({ ...shown, ridge: ridge === "auto" ? null : ridge })}
          />
        </div>
      )}
      {shown.shape !== "flat" && <Pitch roof={shown} onChange={onChange} />}
      {roof === null && <p className="setting-note">The document didn&apos;t show the roof, so this is a guess.</p>}
    </div>
  );
}

function Pitch({ roof, onChange }: { roof: RoofPlan; onChange: (roof: RoofPlan) => void }): ReactNode {
  const { pitch } = roof;
  return (
    <>
      <div className="setting">
        <span>Pitch</span>
        <span className="pitch-now" role="status">
          <Slope pitch={pitch} />
          {describePitch(pitch)}
        </span>
      </div>
      <Switch
        label="Pitch"
        options={pitchesToChoose(roof).map((choice) => ({ value: String(choice), label: roundPitch(choice) }))}
        value={String(pitch)}
        onChange={(next) => onChange(withPitch(roof, Number(next)))}
      />
    </>
  );
}

function Slope({ pitch }: { pitch: number }): ReactNode {
  return (
    <svg viewBox="-1 -13 26 14" aria-hidden="true">
      <path d={`M0 0 12 ${-pitch} 24 0Z`} />
    </svg>
  );
}
