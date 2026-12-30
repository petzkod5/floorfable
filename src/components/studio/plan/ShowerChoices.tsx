import type { ReactNode } from "react";

import { restyledShower, SHOWER_LENGTHS, withEntranceThatFits } from "../../../lib/plan/furniture/showers.ts";
import type { Shower } from "../../../lib/plan/furniture/showers.ts";
import type { Units } from "../../../lib/plan/units.ts";
import { SizeChoices } from "../../cabinets/SizeChoices.tsx";
import { ShowerLooks } from "../../showers/ShowerLooks.tsx";

type ShowerChoicesProps = { shower: Shower; units: Units; onChange: (next: Shower) => void };

export function ShowerChoices({ shower, units, onChange }: ShowerChoicesProps): ReactNode {
  return (
    <>
      <SizeChoices
        size={shower.size}
        sold={SHOWER_LENGTHS}
        units={units}
        onChange={(changed) => onChange(withEntranceThatFits({ ...shower, size: { ...shower.size, ...changed } }))}
      />
      <ShowerLooks shower={shower} onChange={(look) => onChange(restyledShower(shower, look))} />
    </>
  );
}
