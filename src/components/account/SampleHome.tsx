"use client";

import { useMemo } from "react";
import type { ReactNode } from "react";

import { buildHouse } from "../../lib/house/house.ts";
import { buildPlan } from "../../lib/plan/build.ts";
import { samplePlan } from "../../lib/sample.ts";
import { HideIfBroken } from "../HideIfBroken.tsx";
import { LazyStage } from "../LazyStage.tsx";

const FROM_THE_FRONT_CORNER = [-0.4, 0.68, 0.62] as const;

export function SampleHome(): ReactNode {
  const house = useMemo(() => buildHouse([{ name: "Sample", storey: 0, plan: buildPlan(samplePlan) }]), []);
  return (
    <div className="sample-home" aria-hidden="true">
      <HideIfBroken>
        <LazyStage
          house={house}
          floor={0}
          mode="model"
          units="ft"
          sun={null}
          furnished={false}
          seenFrom={FROM_THE_FRONT_CORNER}
        />
      </HideIfBroken>
    </div>
  );
}
