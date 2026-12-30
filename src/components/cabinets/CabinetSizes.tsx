import type { ReactNode } from "react";

import { bottomsFor, hangs, refit, resize, soldBeside } from "../../lib/plan/furniture/cabinets.ts";
import type { Cabinet } from "../../lib/plan/furniture/cabinets.ts";
import type { Units } from "../../lib/plan/units.ts";
import { LengthChoice, SizeChoices } from "./SizeChoices.tsx";

type CabinetSizesProps = { cabinet: Cabinet; units: Units; onChange: (cabinet: Cabinet) => void };

export function CabinetSizes({ cabinet, units, onChange }: CabinetSizesProps): ReactNode {
  const { type, size, bottom } = cabinet;
  return (
    <SizeChoices
      size={size}
      sold={soldBeside(type, size)}
      units={units}
      onChange={(changed) => onChange(refit(cabinet, type, resize(type, size, changed)))}
    >
      {hangs(type) && (
        <LengthChoice
          label="Above the floor"
          meters={bottom}
          sold={bottomsFor(size)}
          units={units}
          onChange={(meters) => onChange({ ...cabinet, bottom: meters })}
        />
      )}
    </SizeChoices>
  );
}
