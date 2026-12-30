import type { ReactNode } from "react";

import { hangsOnWall, heightsToHang, lengthsOnSale } from "../../lib/plan/furniture/appliances.ts";
import type { Appliance, ApplianceSizing } from "../../lib/plan/furniture/appliances.ts";
import type { Units } from "../../lib/plan/units.ts";
import { LengthChoice, SizeChoices } from "../cabinets/SizeChoices.tsx";

type ApplianceSizesProps = {
  appliance: Appliance;
  units: Units;
  onChange: (changed: ApplianceSizing) => void;
};

export function ApplianceSizes({ appliance, units, onChange }: ApplianceSizesProps): ReactNode {
  const { type, size, bottom } = appliance;
  return (
    <SizeChoices
      size={size}
      sold={lengthsOnSale(type)}
      units={units}
      onChange={(changed) => onChange({ size: { ...size, ...changed } })}
    >
      {hangsOnWall(type) && (
        <LengthChoice
          label="Above the floor"
          meters={bottom}
          sold={heightsToHang(appliance)}
          units={units}
          onChange={(meters) => onChange({ bottom: meters })}
        />
      )}
    </SizeChoices>
  );
}
