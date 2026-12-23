"use client";

import { useMemo } from "react";
import type { ReactNode } from "react";

import { buildPlan } from "../../lib/plan/build.ts";
import { samplePlan } from "../../lib/sample.ts";
import { HideIfBroken } from "../HideIfBroken.tsx";
import { LazyStage } from "../LazyStage.tsx";

const FROM_THE_FRONT_CORNER = [-0.4, 0.68, 0.62] as const;

export function SampleHome(): ReactNode {
  const plan = useMemo(() => buildPlan(samplePlan), []);
  return (
    <div className="sample-home" aria-hidden="true">
      <HideIfBroken>
        <LazyStage plan={plan} mode="model" units="ft" sun={null} furnished={false} seenFrom={FROM_THE_FRONT_CORNER} />
      </HideIfBroken>
    </div>
  );
}
