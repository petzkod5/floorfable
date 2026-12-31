import type { ReactNode } from "react";

import type { Hinge } from "../../lib/plan/furniture/cabinets.ts";
import { BENCH_NAMES, benchesFor } from "../../lib/plan/furniture/shower-benches.ts";
import type { BenchKind } from "../../lib/plan/furniture/shower-benches.ts";
import type { Shower, ShowerLook } from "../../lib/plan/furniture/showers.ts";
import { LookRow } from "../cabinets/LookRow.tsx";
import { Switch } from "../Switch.tsx";

type ShowerBenchRowsProps = {
  shower: Shower;
  sides: { value: Hinge; label: string }[];
  onChange: (look: ShowerLook) => void;
};

const NO_BENCH = { value: "none", label: "None" } as const;

export function ShowerBenchRows({ shower: { size, bench }, sides, onChange }: ShowerBenchRowsProps): ReactNode {
  const kinds = benchesFor(size).map((value) => ({ value, label: BENCH_NAMES[value] }));

  function choose(kind: BenchKind | "none"): void {
    onChange({ bench: kind === "none" ? null : { kind, side: bench?.side ?? "left" } });
  }

  return (
    <>
      <LookRow label="Bench">
        {kinds.length === 0 ? (
          <span>Needs a larger shower</span>
        ) : (
          <Switch label="Bench" options={[NO_BENCH, ...kinds]} value={bench?.kind ?? "none"} onChange={choose} />
        )}
      </LookRow>
      {bench && (
        <LookRow label="Side of bench">
          <Switch
            label="Side of the bench"
            options={sides}
            value={bench.side}
            onChange={(side) => onChange({ bench: { ...bench, side } })}
          />
        </LookRow>
      )}
    </>
  );
}
