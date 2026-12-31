import type { ReactNode } from "react";

import { APPLIANCE_FINISHES, FINISH_LOOKS } from "../../lib/plan/furniture/appliances.ts";
import type { ApplianceFinish } from "../../lib/plan/furniture/appliances.ts";
import { LookRow } from "../cabinets/LookRow.tsx";

type FinishChoiceProps = { chosen: ApplianceFinish; onChoose: (finish: ApplianceFinish) => void };

export function FinishChoice({ chosen, onChoose }: FinishChoiceProps): ReactNode {
  return (
    <>
      <LookRow label="Finish">
        <span>{FINISH_LOOKS[chosen].name}</span>
      </LookRow>
      <div className="paint-colors cabinet-colors" role="group" aria-label="Finish">
        {APPLIANCE_FINISHES.map((choice) => {
          const { name, color } = FINISH_LOOKS[choice];
          return (
            <button
              key={choice}
              type="button"
              className="paint-color"
              style={{ backgroundColor: color }}
              title={name}
              aria-label={name}
              aria-pressed={choice === chosen}
              onClick={() => onChoose(choice)}
            />
          );
        })}
      </div>
    </>
  );
}
